import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface Film {
  id: string;
  title: string;
  genre: string;
  rating: number;
  year: number;
  synopsis: string;
  ticket_price: number;
  created_at: string;
}

export interface Seat {
  id: string;
  film_id: string;
  booked_seats: number[];
}

export interface FnBOrder {
  id: string;
  film_id: string;
  film_title: string;
  seat_number: number;
  items: string;
  delivery_minute: number;
  status: 'pending' | 'preparing' | 'on_the_way' | 'delivered';
  timestamp: string;
}

export interface DatabaseSchema {
  films: Film[];
  seats: Seat[];
  fnb_orders?: FnBOrder[];
}

const DB_FILE_PATH = path.join(process.cwd(), 'db.json');

const DEFAULT_FNB_ORDERS: FnBOrder[] = [
  {
    id: "order-1",
    film_id: "f1a23b45-67c8-90d1-e2f3-a4b5c6d7e8f9",
    film_title: "Interstellar",
    seat_number: 3,
    items: "1x Popcorn Premium Caramel, 1x Coca Cola Jumbo",
    delivery_minute: 15,
    status: "preparing",
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString()
  },
  {
    id: "order-2",
    film_id: "a2b34c56-78d9-01e2-f3a4-b5c6d7e8f9a0",
    film_title: "Inception",
    seat_number: 12,
    items: "2x Nachos with Cheese Salsa, 1x Lemon Tea",
    delivery_minute: 30,
    status: "pending",
    timestamp: new Date(Date.now() - 1800000).toISOString()
  },
  {
    id: "order-3",
    film_id: "b3c45d67-89e0-12f3-a4b5-c6d7e8f9a0b1",
    film_title: "The Dark Knight",
    seat_number: 10,
    items: "1x French Fries, 1x Choco Milkshake",
    delivery_minute: 45,
    status: "delivered",
    timestamp: new Date(Date.now() - 3600000 * 4).toISOString()
  }
];

// Initial seed data to make the CineAI app look gorgeous on first visit
const DEFAULT_FILMS: Film[] = [
  {
    id: "f1a23b45-67c8-90d1-e2f3-a4b5c6d7e8f9",
    title: "Interstellar",
    genre: "Sci-Fi, Drama",
    rating: 8.7,
    year: 2014,
    synopsis: "Sekelompok penjelajah melakukan perjalanan menembus lubang cacing di angkasa demi memastikan kelangsungan hidup umat manusia di luar bumi.",
    ticket_price: 50000,
    created_at: new Date(Date.now() - 3600000 * 24).toISOString()
  },
  {
    id: "a2b34c56-78d9-01e2-f3a4-b5c6d7e8f9a0",
    title: "Inception",
    genre: "Action, Sci-Fi",
    rating: 8.8,
    year: 2010,
    synopsis: "Seorang pencuri ulung yang mencuri rahasia berharga dari dalam alam bawah sadar seseorang saat berada dalam fase mimpi mendapatkan misi mustahil yaitu inception.",
    ticket_price: 45000,
    created_at: new Date(Date.now() - 3600000 * 12).toISOString()
  },
  {
    id: "b3c45d67-89e0-12f3-a4b5-c6d7e8f9a0b1",
    title: "The Dark Knight",
    genre: "Action, Crime",
    rating: 9.0,
    year: 2008,
    synopsis: "Saat ancaman gila yang dikenal sebagai Joker menebar teror di kota Gotham, Batman harus menerima salah satu ujian psikologis paling berat demi melawan ketidakadilan.",
    ticket_price: 55000,
    created_at: new Date(Date.now() - 3600000 * 6).toISOString()
  },
  {
    id: "c4d56e78-90f1-23a4-b5c6-d7e8f9a0b1c2",
    title: "Spirited Away",
    genre: "Animation, Fantasy",
    rating: 8.6,
    year: 2001,
    synopsis: "Seorang gadis berusia sepuluh tahun tersesat di dunia magis yang diperintah oleh dewa-dewa, penyihir, dan makhluk gaib, di mana orang tuanya diubah menjadi babi.",
    ticket_price: 35000,
    created_at: new Date(Date.now() - 3600000).toISOString()
  }
];

const DEFAULT_SEATS: Seat[] = DEFAULT_FILMS.map((f, idx) => ({
  id: crypto.randomUUID(),
  film_id: f.id,
  // Let's pre-book some seats to make the dashboard stats interesting
  booked_seats: idx === 0 ? [3, 4, 7, 12] : idx === 1 ? [1, 2, 19, 20] : idx === 2 ? [5, 10, 11] : [8, 9]
}));

export class JSONDatabase {
  private static instance: JSONDatabase;
  private data: DatabaseSchema = { films: [], seats: [], fnb_orders: [] };

  private constructor() {
    this.load();
  }

  public static getInstance(): JSONDatabase {
    if (!JSONDatabase.instance) {
      JSONDatabase.instance = new JSONDatabase();
    }
    return JSONDatabase.instance;
  }

  private load() {
    try {
      if (fs.existsSync(DB_FILE_PATH)) {
        const fileContent = fs.readFileSync(DB_FILE_PATH, 'utf-8');
        this.data = JSON.parse(fileContent);
        // Guarantee fields exist
        if (!this.data.films) this.data.films = [];
        if (!this.data.seats) this.data.seats = [];
        if (!this.data.fnb_orders) this.data.fnb_orders = [];
        
        // Ensure every film has a ticket_price
        this.data.films = this.data.films.map(f => ({
          ...f,
          ticket_price: f.ticket_price !== undefined ? f.ticket_price : 50000
        }));
        
        // Ensure fnb_orders contains initial values if it was empty in old file
        if (this.data.fnb_orders.length === 0) {
          this.data.fnb_orders = DEFAULT_FNB_ORDERS;
          this.save();
        }
      } else {
        this.data = { films: DEFAULT_FILMS, seats: DEFAULT_SEATS, fnb_orders: DEFAULT_FNB_ORDERS };
        this.save();
      }
    } catch (e) {
      console.error('Error loading database, resetting to default:', e);
      this.data = { films: DEFAULT_FILMS, seats: DEFAULT_SEATS, fnb_orders: DEFAULT_FNB_ORDERS };
    }
  }

  public save() {
    try {
      const tempPath = DB_FILE_PATH + '.tmp';
      fs.writeFileSync(tempPath, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tempPath, DB_FILE_PATH);
    } catch (e) {
      console.error('Error saving database:', e);
    }
  }

  public getFilms(): Film[] {
    return this.data.films;
  }

  public getSeats(): Seat[] {
    return this.data.seats;
  }

  public getFnBOrders(): FnBOrder[] {
    if (!this.data.fnb_orders) {
      this.data.fnb_orders = [];
    }
    return this.data.fnb_orders;
  }

  public setFilms(films: Film[]) {
    this.data.films = films;
    this.save();
  }

  public setSeats(seats: Seat[]) {
    this.data.seats = seats;
    this.save();
  }

  public setFnBOrders(orders: FnBOrder[]) {
    this.data.fnb_orders = orders;
    this.save();
  }
}
