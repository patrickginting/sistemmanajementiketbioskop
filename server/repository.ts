import crypto from 'crypto';
import { JSONDatabase, Film, Seat } from './db.js';

export interface CreateFilmRequest {
  title: string;
  genre: string;
  rating: number;
  year: number;
  synopsis: string;
  ticket_price?: number;
}

export interface UpdateFilmRequest {
  title?: string;
  genre?: string;
  rating?: number;
  year?: number;
  synopsis?: string;
  ticket_price?: number;
}

export interface FilmRepository {
  getAll(): Promise<Film[]>;
  getByID(id: string): Promise<Film | null>;
  create(req: CreateFilmRequest): Promise<Film>;
  update(id: string, req: UpdateFilmRequest): Promise<Film | null>;
  delete(id: string): Promise<boolean>;
  count(): Promise<number>;
}

export interface SeatRepository {
  getByFilmID(filmID: string): Promise<Seat | null>;
  initialize(filmID: string): Promise<void>;
  updateBookedSeats(filmID: string, bookedSeats: number[]): Promise<void>;
  resetBookedSeats(filmID: string): Promise<void>;
  getTotalBookedCount(): Promise<number>;
  getTotalCapacity(): Promise<number>;
}

export class JSONFilmRepository implements FilmRepository {
  private db = JSONDatabase.getInstance();

  async getAll(): Promise<Film[]> {
    const films = this.db.getFilms();
    // Sort by created_at DESC
    return [...films].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  async getByID(id: string): Promise<Film | null> {
    const films = this.db.getFilms();
    return films.find(f => f.id === id) || null;
  }

  async create(req: CreateFilmRequest): Promise<Film> {
    const films = this.db.getFilms();
    const newFilm: Film = {
      id: crypto.randomUUID(),
      title: req.title,
      genre: req.genre,
      rating: req.rating,
      year: req.year,
      synopsis: req.synopsis || '',
      ticket_price: req.ticket_price !== undefined ? req.ticket_price : 50000,
      created_at: new Date().toISOString()
    };
    films.push(newFilm);
    this.db.setFilms(films);
    return newFilm;
  }

  async update(id: string, req: UpdateFilmRequest): Promise<Film | null> {
    const films = this.db.getFilms();
    const idx = films.findIndex(f => f.id === id);
    if (idx === -1) return null;

    const existing = films[idx];
    const updated: Film = {
      ...existing,
      title: req.title !== undefined ? req.title : existing.title,
      genre: req.genre !== undefined ? req.genre : existing.genre,
      rating: req.rating !== undefined ? req.rating : existing.rating,
      year: req.year !== undefined ? req.year : existing.year,
      synopsis: req.synopsis !== undefined ? req.synopsis : existing.synopsis,
      ticket_price: req.ticket_price !== undefined ? req.ticket_price : existing.ticket_price,
    };

    films[idx] = updated;
    this.db.setFilms(films);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const films = this.db.getFilms();
    const filtered = films.filter(f => f.id !== id);
    if (filtered.length === films.length) return false;

    this.db.setFilms(filtered);

    // CASCADE DELETE: Remove matching seats automatically
    const seats = this.db.getSeats();
    const filteredSeats = seats.filter(s => s.film_id !== id);
    this.db.setSeats(filteredSeats);

    return true;
  }

  async count(): Promise<number> {
    return this.db.getFilms().length;
  }
}

export class JSONSeatRepository implements SeatRepository {
  private db = JSONDatabase.getInstance();

  async getByFilmID(filmID: string): Promise<Seat | null> {
    const seats = this.db.getSeats();
    return seats.find(s => s.film_id === filmID) || null;
  }

  async initialize(filmID: string): Promise<void> {
    const seats = this.db.getSeats();
    // check duplicate
    if (seats.some(s => s.film_id === filmID)) return;

    const newSeat: Seat = {
      id: crypto.randomUUID(),
      film_id: filmID,
      booked_seats: []
    };
    seats.push(newSeat);
    this.db.setSeats(seats);
  }

  async updateBookedSeats(filmID: string, bookedSeats: number[]): Promise<void> {
    const seats = this.db.getSeats();
    const idx = seats.findIndex(s => s.film_id === filmID);
    if (idx === -1) {
      // Initialize if not present
      const newSeat: Seat = {
        id: crypto.randomUUID(),
        film_id: filmID,
        booked_seats: bookedSeats
      };
      seats.push(newSeat);
    } else {
      seats[idx].booked_seats = bookedSeats;
    }
    this.db.setSeats(seats);
  }

  async resetBookedSeats(filmID: string): Promise<void> {
    const seats = this.db.getSeats();
    const idx = seats.findIndex(s => s.film_id === filmID);
    if (idx !== -1) {
      seats[idx].booked_seats = [];
      this.db.setSeats(seats);
    }
  }

  async getTotalBookedCount(): Promise<number> {
    const seats = this.db.getSeats();
    return seats.reduce((total, s) => total + (s.booked_seats?.length || 0), 0);
  }

  async getTotalCapacity(): Promise<number> {
    const seatsNum = this.db.getSeats().length;
    // Each film has 20 seats capacity as specified in the blueprint
    return seatsNum * 20;
  }
}

export interface FnBRepository {
  getAll(): Promise<FnBOrder[]>;
  create(order: FnBOrder): Promise<FnBOrder>;
  updateStatus(id: string, status: 'pending' | 'preparing' | 'on_the_way' | 'delivered'): Promise<FnBOrder | null>;
  delete(id: string): Promise<boolean>;
}

import { FnBOrder } from './db.js';

export class JSONFnBRepository implements FnBRepository {
  private db = JSONDatabase.getInstance();

  async getAll(): Promise<FnBOrder[]> {
    return this.db.getFnBOrders();
  }

  async create(order: FnBOrder): Promise<FnBOrder> {
    const orders = this.db.getFnBOrders();
    orders.push(order);
    this.db.setFnBOrders(orders);
    return order;
  }

  async updateStatus(id: string, status: 'pending' | 'preparing' | 'on_the_way' | 'delivered'): Promise<FnBOrder | null> {
    const orders = this.db.getFnBOrders();
    const idx = orders.findIndex(o => o.id === id);
    if (idx === -1) return null;
    orders[idx].status = status;
    this.db.setFnBOrders(orders);
    return orders[idx];
  }

  async delete(id: string): Promise<boolean> {
    const orders = this.db.getFnBOrders();
    const filtered = orders.filter(o => o.id !== id);
    if (filtered.length === orders.length) return false;
    this.db.setFnBOrders(filtered);
    return true;
  }
}
