import express from 'express';
import path from 'path';
import cors from 'cors';
import dotenv from 'dotenv';
import { JSONFilmRepository, JSONSeatRepository, FilmRepository, SeatRepository, FnBRepository, JSONFnBRepository } from './server/repository.js';
import { PostgresFilmRepository, PostgresSeatRepository, PostgresFnBRepository } from './server/postgres_repository.js';
import { getPostgresPool } from './server/postgres.js';
import { FilmService, SeatService, AIService } from './server/service.js';

// Load environmental variables
dotenv.config();

const app = express();
const PORT = 3000; // Bind to port 3000 as required in instructions

// Express Middleware
app.use(express.json());
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Accept', 'Authorization', 'Content-Type', 'X-CSRF-Token'],
}));

// Dependency Injection Setup: Dynamic select from Postgres or JSON DBfallback
let filmRepo: FilmRepository;
let seatRepo: SeatRepository;
let fnbRepo: FnBRepository;

const pool = getPostgresPool();
if (pool) {
  console.log('🔌 [CineAI] PostgreSQL database connection pool detected. Using PostgreSQL store!');
  filmRepo = new PostgresFilmRepository();
  seatRepo = new PostgresSeatRepository();
  fnbRepo = new PostgresFnBRepository();
} else {
  console.log('📂 [CineAI] No PostgreSQL credentials in .env. Falling back to lightweight db.json local file!');
  filmRepo = new JSONFilmRepository();
  seatRepo = new JSONSeatRepository();
  fnbRepo = new JSONFnBRepository();
}

const filmService = new FilmService(filmRepo, seatRepo);
const seatService = new SeatService(seatRepo, filmRepo);
const aiService = new AIService(filmRepo, seatRepo);

// Helper function to return unified model response envelope Standard
function writeJSON(res: express.Response, status: number, payload: any) {
  res.status(status).json(payload);
}

function writeSuccess(res: express.Response, status: number, message: string, data: any) {
  writeJSON(res, status, { success: true, message, data });
}

function writeError(res: express.Response, status: number, message: string) {
  writeJSON(res, status, { success: false, message, error: message });
}

// 1. API Health Check Endpoint
app.get('/api/health', (req, res) => {
  writeSuccess(res, 200, 'CineAI API is running', { status: 'healthy' });
});

// 2. Dashboard Statistics Endpoint
app.get('/api/dashboard', async (req, res) => {
  try {
    const stats = await seatService.getDashboardStats();
    writeSuccess(res, 200, 'Dashboard berhasil diambil', stats);
  } catch (e: any) {
    writeError(res, 500, e.message);
  }
});

// 3. Films CRUD Endpoints
app.get('/api/films', async (req, res) => {
  try {
    const films = await filmService.getAll();
    writeSuccess(res, 200, 'Daftar film berhasil diambil', films);
  } catch (e: any) {
    writeError(res, 500, e.message);
  }
});

app.get('/api/films/:id', async (req, res) => {
  try {
    const film = await filmService.getByID(req.params.id);
    writeSuccess(res, 200, 'Detail film berhasil diambil', film);
  } catch (e: any) {
    writeError(res, 404, e.message);
  }
});

app.post('/api/films', async (req, res) => {
  try {
    const film = await filmService.create(req.body);
    writeSuccess(res, 211, 'Film berhasil ditambahkan', film); // 211 or 201
  } catch (e: any) {
    writeError(res, 400, e.message);
  }
});

app.put('/api/films/:id', async (req, res) => {
  try {
    const film = await filmService.update(req.params.id, req.body);
    writeSuccess(res, 200, 'Film berhasil diperbarui', film);
  } catch (e: any) {
    writeError(res, 400, e.message);
  }
});

app.delete('/api/films/:id', async (req, res) => {
  try {
    await filmService.delete(req.params.id);
    writeSuccess(res, 200, 'Film berhasil dihapus', null);
  } catch (e: any) {
    writeError(res, 404, e.message);
  }
});

// 4. Seats Booking Endpoints
app.get('/api/seats/:film_id', async (req, res) => {
  try {
    const seat = await seatService.getSeatsByFilm(req.params.film_id);
    writeSuccess(res, 200, 'Data kursi berhasil diambil', seat);
  } catch (e: any) {
    writeError(res, 404, e.message);
  }
});

app.post('/api/seats/:film_id/book', async (req, res) => {
  try {
    const seat = await seatService.bookSeats(req.params.film_id, req.body.seat_numbers);
    writeSuccess(res, 200, 'Kursi berhasil dipesan', seat);
  } catch (e: any) {
    writeError(res, 400, e.message);
  }
});

app.post('/api/seats/:film_id/reset', async (req, res) => {
  try {
    const seat = await seatService.resetSeats(req.params.film_id);
    writeSuccess(res, 200, 'Kursi berhasil direset', seat);
  } catch (e: any) {
    writeError(res, 400, e.message);
  }
});

// 4.5. Real-Time F&B Delivery Order Endpoints
app.get('/api/fnb-orders', async (req, res) => {
  try {
    const orders = await fnbRepo.getAll();
    writeSuccess(res, 200, 'Daftar pesanan F&B berhasil diambil', orders);
  } catch (e: any) {
    writeError(res, 500, e.message);
  }
});

app.post('/api/fnb-orders', async (req, res) => {
  try {
    const { film_id, film_title, seat_number, items, delivery_minute } = req.body;
    if (!film_id || !film_title || !seat_number || !items || !delivery_minute) {
      writeError(res, 400, 'Semua kolom wajib diisi (film_id, film_title, seat_number, items, delivery_minute)');
      return;
    }
    const crypto = await import('crypto');
    const order = {
      id: crypto.randomUUID(),
      film_id,
      film_title,
      seat_number: parseInt(seat_number, 10),
      items,
      delivery_minute: parseInt(delivery_minute, 10),
      status: 'pending' as const,
      timestamp: new Date().toISOString()
    };
    const created = await fnbRepo.create(order);
    writeSuccess(res, 201, 'Pesanan F&B berhasil dibuat', created);
  } catch (e: any) {
    writeError(res, 500, e.message);
  }
});

app.put('/api/fnb-orders/:id', async (req, res) => {
  try {
    const { status } = req.body;
    if (!status) {
      writeError(res, 400, 'Status wajib diisi');
      return;
    }
    const updated = await fnbRepo.updateStatus(req.params.id, status);
    if (!updated) {
      writeError(res, 404, 'Pesanan F&B tidak ditemukan');
      return;
    }
    writeSuccess(res, 200, 'Status pesanan F&B berhasil diperbarui', updated);
  } catch (e: any) {
    writeError(res, 500, e.message);
  }
});

app.delete('/api/fnb-orders/:id', async (req, res) => {
  try {
    const success = await fnbRepo.delete(req.params.id);
    if (!success) {
      writeError(res, 404, 'Pesanan F&B tidak ditemukan');
      return;
    }
    writeSuccess(res, 200, 'Pesanan F&B berhasil dibatalkan', null);
  } catch (e: any) {
    writeError(res, 500, e.message);
  }
});

// 5. AI Recommendation Endpoint
app.post('/api/ai/recommend', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      writeError(res, 400, "Field 'prompt' wajib diisi");
      return;
    }
    const result = await aiService.recommend(prompt);
    writeSuccess(res, 200, "Rekomendasi berhasil dihasilkan", { recommendation: result });
  } catch (e: any) {
    writeError(res, 500, e.message);
  }
});

// 6. AI Predictive Analytics Strategy Endpoint (Option B)
app.get('/api/ai/predictive-analytics', async (req, res) => {
  try {
    const result = await aiService.generatePredictiveAnalytics();
    writeSuccess(res, 200, "Analisis prediktif berhasil dihasilkan", result);
  } catch (e: any) {
    writeError(res, 500, e.message);
  }
});

// Vite Middleware for Development or Static Files for Production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 CineAI Server running at http://localhost:${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

startServer();
