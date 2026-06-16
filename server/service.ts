import { FilmRepository, SeatRepository, CreateFilmRequest, UpdateFilmRequest } from './repository.js';
import { Film, Seat } from './db.js';
import { GoogleGenAI } from '@google/genai';

export interface DashboardStats {
  total_films: number;
  total_seats_booked: number;
  total_seats_capacity: number;
  occupancy_percentage: number;
}

export class FilmService {
  constructor(
    private filmRepo: FilmRepository,
    private seatRepo: SeatRepository
  ) {}

  async getAll(): Promise<Film[]> {
    return this.filmRepo.getAll();
  }

  async getByID(id: string): Promise<Film> {
    const film = await this.filmRepo.getByID(id);
    if (!film) {
      throw new Error(`Film dengan id ${id} tidak ditemukan`);
    }
    return film;
  }

  async create(req: CreateFilmRequest): Promise<Film> {
    if (!req.title) {
      throw new Error('title wajib diisi');
    }
    if (!req.genre) {
      throw new Error('genre wajib diisi');
    }
    if (req.rating === undefined || req.rating < 0.0 || req.rating > 10.0) {
      throw new Error('rating harus antara 0.0 dan 10.0');
    }
    if (!req.year || req.year < 1888 || req.year > 2100) {
      throw new Error('tahun tidak valid (harus antara 1888 dan 2100)');
    }

    const film = await this.filmRepo.create(req);
    try {
      // Initialize seats for the new film
      await this.seatRepo.initialize(film.id);
    } catch (e: any) {
      // rollback film creation
      await this.filmRepo.delete(film.id);
      throw new Error(`Gagal menginisialisasi kursi untuk film: ${e.message}`);
    }
    return film;
  }

  async update(id: string, req: UpdateFilmRequest): Promise<Film> {
    if (req.rating !== undefined && (req.rating < 0.0 || req.rating > 10.0)) {
      throw new Error('rating harus antara 0.0 dan 10.0');
    }
    if (req.year !== undefined && (req.year < 1888 || req.year > 2100)) {
      throw new Error('tahun tidak valid (harus antara 1888 dan 2100)');
    }

    const updated = await this.filmRepo.update(id, req);
    if (!updated) {
      throw new Error(`Film dengan id ${id} tidak ditemukan`);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    const success = await this.filmRepo.delete(id);
    if (!success) {
      throw new Error(`Film dengan id ${id} tidak ditemukan`);
    }
  }
}

export class SeatService {
  constructor(
    private seatRepo: SeatRepository,
    private filmRepo: FilmRepository
  ) {}

  async getSeatsByFilm(filmID: string): Promise<Seat> {
    let seat = await this.seatRepo.getByFilmID(filmID);
    if (!seat) {
      // If by some chance seats aren't initialized yet, initialize them
      await this.seatRepo.initialize(filmID);
      seat = await this.seatRepo.getByFilmID(filmID);
      if (!seat) {
        throw new Error(`Data seats untuk film ${filmID} tidak ditemukan`);
      }
    }
    return seat;
  }

  async bookSeats(filmID: string, seatNumbers: number[]): Promise<Seat> {
    if (!seatNumbers || seatNumbers.length === 0) {
      throw new Error('minimal satu nomor kursi harus dipilih');
    }

    const seat = await this.getSeatsByFilm(filmID);
    const bookedSet = new Set(seat.booked_seats);

    for (const num of seatNumbers) {
      if (num < 1 || num > 20) {
        throw new Error(`nomor kursi ${num} tidak valid (harus 1-20)`);
      }
      if (bookedSet.has(num)) {
        throw new Error(`kursi nomor ${num} sudah dipesan`);
      }
    }

    // Merge and update
    const merged = Array.from(new Set([...seat.booked_seats, ...seatNumbers])).sort((a, b) => a - b);
    await this.seatRepo.updateBookedSeats(filmID, merged);

    return this.getSeatsByFilm(filmID);
  }

  async resetSeats(filmID: string): Promise<Seat> {
    await this.seatRepo.resetBookedSeats(filmID);
    return this.getSeatsByFilm(filmID);
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const totalFilms = await this.filmRepo.count();
    const totalSeatsBooked = await this.seatRepo.getTotalBookedCount();
    const totalSeatsCapacity = await this.seatRepo.getTotalCapacity();
    
    let occupancyPercentage = 0.0;
    if (totalSeatsCapacity > 0) {
      occupancyPercentage = (totalSeatsBooked / totalSeatsCapacity) * 100.0;
    }

    return {
      total_films: totalFilms,
      total_seats_booked: totalSeatsBooked,
      total_seats_capacity: totalSeatsCapacity,
      occupancy_percentage: occupancyPercentage
    };
  }
}

export class AIService {
  private apiKey = process.env.GEMINI_API_KEY;
  private ai: GoogleGenAI | null = null;

  constructor(
    private filmRepo: FilmRepository,
    private seatRepo: SeatRepository
  ) {
    if (this.apiKey && this.apiKey !== "MY_GEMINI_API_KEY") {
      this.ai = new GoogleGenAI({
        apiKey: this.apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
  }

  async recommend(prompt: string): Promise<string> {
    const films = await this.filmRepo.getAll();

    if (!this.ai) {
      return this.localFallback(prompt, films);
    }

    return this.callGeminiAPI(prompt, films);
  }

  async generatePredictiveAnalytics(): Promise<any> {
    const films = await this.filmRepo.getAll();
    const analyticsData: any[] = [];

    for (const f of films) {
      const seats = await this.seatRepo.getByFilmID(f.id);
      const bookedCount = seats ? seats.booked_seats.length : 0;
      const capacity = 20; // 4x5 seat grid
      const occupancyRate = capacity > 0 ? (bookedCount / capacity) * 100 : 0;

      analyticsData.push({
        id: f.id,
        title: f.title,
        genre: f.genre,
        rating: f.rating,
        year: f.year,
        synopsis: f.synopsis,
        bookedCount,
        capacity,
        occupancyRate
      });
    }

    if (!this.ai) {
      return this.localPredictiveFallback(analyticsData);
    }

    return this.callGeminiPredictiveAPI(analyticsData);
  }

  private localPredictiveFallback(data: any[]): any {
    // Generate intelligent-looking mock predictions based on structural rules
    const pricing = data.map(f => {
      let recommendedSurcharge = 'Normal (Standard)';
      let suggestedPriceIdr = 50000;
      let rationale = '';

      if (f.occupancyRate >= 60) {
        recommendedSurcharge = 'Hot Item Surge (+25%)';
        suggestedPriceIdr = 62500;
        rationale = `Okupansi tinggi (${f.occupancyRate.toFixed(0)}%) mengindikasikan antusiasme luar biasa. Naikkan harga untuk mengoptimalkan profitabilitas dari sisa kursi.`;
      } else if (f.occupancyRate > 0 && f.occupancyRate < 30) {
        recommendedSurcharge = 'Empty Seat Promo (-15%)';
        suggestedPriceIdr = 42500;
        rationale = `Okupansi rendah (${f.occupancyRate.toFixed(0)}%). Diskon harga tiket untuk mendongkrak minat beli menit-menit terakhir sebelum penayangan.`;
      } else if (f.rating >= 8.5) {
        recommendedSurcharge = 'Premium Quality Surcharge (+10%)';
        suggestedPriceIdr = 55000;
        rationale = `Rating film sangat tinggi (⭐ ${f.rating.toFixed(1)}). Penonton bersedia membayar tiket kualitas premium untuk pengalaman mahakarya terjamin.`;
      } else {
        recommendedSurcharge = 'Normal (Standard)';
        suggestedPriceIdr = 50000;
        rationale = 'Okupansi stabil di tingkat wajar. Pertahankan harga standar sebesar Rp 50.000 untuk kepuasan pelanggan reguler.';
      }

      return {
        filmId: f.id,
        filmTitle: f.title,
        occupancyRate: f.occupancyRate,
        recommendedSurcharge,
        suggestedPriceIdr,
        rationale
      };
    });

    // Detect unique genres in datasets
    const genres = Array.from(new Set(data.map(f => f.genre.split(',')[0].trim())));
    const concessions = genres.map(genre => {
      let category = `${genre} Spectators`;
      let thematicCombo = 'The Standard Popcorn Box';
      let projectedDemand = 'Medium';
      let bestSellers = ['Popcorn Asin Medium', 'Coca Cola Dingin'];
      let stockWarning = 'Stok berada pada level aman.';

      const lg = genre.toLowerCase();
      if (lg.includes('action') || lg.includes('petualangan') || lg.includes('adventure') || lg.includes('scifi') || lg.includes('sci-fi')) {
        category = 'Sci-Fi & Action Seekers';
        thematicCombo = 'Supernova Neon Combo';
        projectedDemand = 'High';
        bestSellers = ['Popcorn Caramel Jumbo', 'Galaxy Blue Slushy', 'Spicy Potato Wedges'];
        stockWarning = 'Tingkatkan stok jagung dan sirup perasa hingga +30% karena volume penonton tipe ini konsumtif.';
      } else if (lg.includes('drama') || lg.includes('romance') || lg.includes('sedih') || lg.includes('cinta')) {
        category = 'Drama & Emotional Viewers';
        thematicCombo = 'Sweetheart Tears Combo';
        projectedDemand = 'Medium';
        bestSellers = ['Sweet Butter Popcorn', 'Chamomile Hot Tea', 'Soft Tissues Box'];
        stockWarning = 'Siapkan ekstra tisu di resepsionis dan pastikan pasokan teh hangat serta manis terekstraksi optimal.';
      } else if (lg.includes('horor') || lg.includes('thriller') || lg.includes('horror')) {
        category = 'Adrenaline & Horror Fans';
        thematicCombo = 'Scream Dark Combo';
        projectedDemand = 'High';
        bestSellers = ['Spicy Fireball Popcorn', 'Bloody Cherry Soda', 'Sosis Bakar Monster'];
        stockWarning = 'Menu pedas dan soda sangat laku untuk meredakan ketegangan. Naikkan stok bahan sosis & serbuk pedas.';
      }

      return {
        category,
        thematicCombo,
        projectedDemand,
        bestSellers,
        stockWarning
      };
    });

    if (concessions.length === 0) {
      concessions.push({
        category: 'Cinema Lovers',
        thematicCombo: 'Deluxe Cinema Combo',
        projectedDemand: 'Medium',
        bestSellers: ['Caramel Popcorn', 'Iced Sweet Tea'],
        stockWarning: 'Stok seimbang.'
      });
    }

    const doubleFeatures: any[] = [];
    if (data.length >= 2) {
      doubleFeatures.push({
        promoName: 'Double-Feature Epic Blockbuster Promo',
        filmA: data[0].title,
        filmB: data[1].title,
        comboDiscount: 'Diskon Paket Bundling 20% + Bonus Popcorn',
        targetAudience: 'Penonton bioskop akhir pekan dan pecinta maraton layar lebar.'
      });
    } else {
      doubleFeatures.push({
        promoName: 'Single-Sensation Solo Event',
        filmA: data[0]?.title || 'Film Utama',
        filmB: 'N/A (Kurang film pembanding)',
        comboDiscount: 'Diskon 10% untuk Pembelian Tiket Kedua',
        targetAudience: 'Pasangan dan rombongan keluarga berkumpul.'
      });
    }

    return {
      pricing,
      concessions,
      doubleFeatures,
      summary: 'Analisis Prediktif AI (Fallback Lokal): Sistem merekomendasikan pengetatan stok pada snack bar untuk film bergenre aksi/drama berokupansi tinggi, serta menerapkan diskon dinamis pada film berpeminat rendah demi meningkatkan load factor teater.'
    };
  }

  private async callGeminiPredictiveAPI(analyticsData: any[]): Promise<any> {
    const prompt = `Kamu adalah Chief Operating Officer (COO) dan AI Bioskop Analis tingkat tinggi di CineAI.
Gunakan data daftar film bioskop beserta status okupansi terisi saat ini untuk menghasilkan predictive analytics dan strategi manajemen bioskop:

DATA INPUT:
${JSON.stringify(analyticsData, null, 2)}

Buatkan analisis mendalam dan hasilkan respon berformat JSON murni yang memuat rekomendasi Dynamic Pricing, snack bar yang laku terarah untuk segmentasi penonton, double features promo, serta summary.

Gunakan format JSON murni ini persis tanpa markdown pembungkus selain JSON saja:
{
  "pricing": [
    {
      "filmId": "ID bioskop film",
      "filmTitle": "Judul film",
      "occupancyRate": 45.2,
      "recommendedSurcharge": "Promo (-15%) / Normal / Hot Item Surge (+25%) / Premium (+10%)",
      "suggestedPriceIdr": 45000,
      "rationale": "Alasan detail merekomendasikan penetapan harga ini berdasarkan tingkat keterisian kursi saat ini."
    }
  ],
  "concessions": [
    {
      "category": "Segmentasi penonton film tertentu",
      "thematicCombo": "Nama combo kreatif bertema film",
      "projectedDemand": "High / Medium / Low",
      "bestSellers": ["Daftar item makanan/minuman terlaris prediktif"],
      "stockWarning": "Saran manajemen inventory operasional snack bar yang spesifik."
    }
  ],
  "doubleFeatures": [
    {
      "promoName": "Nama promo maraton film ganda yang bombastis",
      "filmA": "Judul film pertama",
      "filmB": "Judul film kedua yang cocok dipasang maraton",
      "comboDiscount": "Skema diskon pembundelan",
      "targetAudience": "Target pemasaran"
    }
  ],
  "summary": "Analisis operasional ringkas berbobot dari AI mengenai performa bisnis bioskop CineAI pekan ini."
}`;

    try {
      const response = await this.ai!.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json'
        }
      });

      if (response && response.text) {
        return JSON.parse(response.text.trim());
      }

      return this.localPredictiveFallback(analyticsData);
    } catch (e) {
      console.error('Call Gemini Predictive API error, fallback:', e);
      return this.localPredictiveFallback(analyticsData);
    }
  }

  private localFallback(prompt: string, films: Film[]): string {
    const query = prompt.toLowerCase();
    const matches: string[] = [];

    for (const f of films) {
      if (
        f.title.toLowerCase().includes(query) ||
        f.genre.toLowerCase().includes(query) ||
        (f.synopsis && f.synopsis.toLowerCase().includes(query))
      ) {
        matches.push(`- **${f.title}** (${f.year}) | Genre: ${f.genre} | Rating: ⭐ ${f.rating.toFixed(1)}\n  *Sinopsis: ${f.synopsis || 'Tidak ada'}*`);
      }
    }

    if (matches.length === 0) {
      // Suggest top rating movie as recommendation if nothing matches
      const sortedByRating = [...films].sort((a, b) => b.rating - a.rating);
      const top3 = sortedByRating.slice(0, 3).map(f => `- **${f.title}** (Rating: ⭐ ${f.rating.toFixed(1)})`);
      return `Tidak ada film yang cocok dengan pencarian '${prompt}'. Coba kata kunci lain atau genre.\n\nBerikut beberapa film populer berperingkat tertinggi saat ini:\n${top3.join('\n')}`;
    }

    return `Berdasarkan pencarian '${prompt}', berikut rekomendasi film terbaik yang tersedia di bioskop:\n\n${matches.join('\n\n')}`;
  }

  private async callGeminiAPI(prompt: string, films: Film[]): Promise<string> {
    let filmContext = 'Daftar film yang tersedia di bioskop:\n';
    for (const f of films) {
      filmContext += `- ID: ${f.id} | Judul: ${f.title} | Genre: ${f.genre} | Rating: ${f.rating.toFixed(1)} | Tahun: ${f.year} | Sinopsis: ${f.synopsis}\n`;
    }

    // System instruction injected into prompt
    const fullPrompt = `Kamu adalah asisten rekomendasi film bioskop yang membantu dan ramah untuk CineAI.
Berikut adalah daftar film yang tersedia saat ini:

${filmContext}

Pertanyaan/permintaan pengguna: ${prompt}

Berikan rekomendasi yang spesifik, ramah, dan informatif dalam Bahasa Indonesia.
Sebutkan judul film yang direkomendasikan secara tepat dari daftar yang tersedia, sebutkan genre, rating, dan berikan alasan kenapa film tersebut cocok berdasarkan permintaannya.`;

    try {
      const response = await this.ai!.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: fullPrompt,
      });

      if (response && response.text) {
        return response.text;
      }

      return this.localFallback(prompt, films);
    } catch (e) {
      console.error('Call Gemini API error, falling back:', e);
      return this.localFallback(prompt, films);
    }
  }
}
