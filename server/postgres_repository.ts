import { FilmRepository, SeatRepository, CreateFilmRequest, UpdateFilmRequest } from './repository.js';
import { Film, Seat } from './db.js';
import { getPostgresPool } from './postgres.js';

export class PostgresFilmRepository implements FilmRepository {
  private getPool() {
    const pool = getPostgresPool();
    if (!pool) {
      throw new Error('Postgres connection pool is not configured. Check your .env variables.');
    }
    return pool;
  }

  async getAll(): Promise<Film[]> {
    const pool = this.getPool();
    const query = `
      SELECT id, title, genre, CAST(rating AS double precision) as rating, year, synopsis, COALESCE(ticket_price, 50000)::int as ticket_price, created_at
      FROM films 
      ORDER BY created_at DESC
    `;
    const result = await pool.query(query);
    return result.rows.map(row => ({
      id: row.id,
      title: row.title,
      genre: row.genre,
      rating: parseFloat(row.rating),
      year: parseInt(row.year, 10),
      synopsis: row.synopsis,
      ticket_price: parseInt(row.ticket_price, 10),
      created_at: row.created_at.toISOString(),
    }));
  }

  async getByID(id: string): Promise<Film | null> {
    const pool = this.getPool();
    const query = `
      SELECT id, title, genre, CAST(rating AS double precision) as rating, year, synopsis, COALESCE(ticket_price, 50000)::int as ticket_price, created_at
      FROM films 
      WHERE id = $1
    `;
    const result = await pool.query(query, [id]);
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      id: row.id,
      title: row.title,
      genre: row.genre,
      rating: parseFloat(row.rating),
      year: parseInt(row.year, 10),
      synopsis: row.synopsis,
      ticket_price: parseInt(row.ticket_price, 10),
      created_at: row.created_at.toISOString(),
    };
  }

  async create(req: CreateFilmRequest): Promise<Film> {
    const pool = this.getPool();
    const query = `
      INSERT INTO films (title, genre, rating, year, synopsis, ticket_price)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, title, genre, CAST(rating AS double precision) as rating, year, synopsis, COALESCE(ticket_price, 50000)::int as ticket_price, created_at
    `;
    const result = await pool.query(query, [
      req.title,
      req.genre,
      req.rating,
      req.year,
      req.synopsis || '',
      req.ticket_price !== undefined ? req.ticket_price : 50000,
    ]);
    const row = result.rows[0];
    return {
      id: row.id,
      title: row.title,
      genre: row.genre,
      rating: parseFloat(row.rating),
      year: parseInt(row.year, 10),
      synopsis: row.synopsis,
      ticket_price: parseInt(row.ticket_price, 10),
      created_at: row.created_at.toISOString(),
    };
  }

  async update(id: string, req: UpdateFilmRequest): Promise<Film | null> {
    const pool = this.getPool();
    // Retrieve current values first
    const existing = await this.getByID(id);
    if (!existing) return null;

    const title = req.title !== undefined ? req.title : existing.title;
    const genre = req.genre !== undefined ? req.genre : existing.genre;
    const rating = req.rating !== undefined ? req.rating : existing.rating;
    const year = req.year !== undefined ? req.year : existing.year;
    const synopsis = req.synopsis !== undefined ? req.synopsis : existing.synopsis;
    const ticket_price = req.ticket_price !== undefined ? req.ticket_price : existing.ticket_price;

    const query = `
      UPDATE films 
      SET title = $1, genre = $2, rating = $3, year = $4, synopsis = $5, ticket_price = $6
      WHERE id = $7
      RETURNING id, title, genre, CAST(rating AS double precision) as rating, year, synopsis, COALESCE(ticket_price, 50000)::int as ticket_price, created_at
    `;
    const result = await pool.query(query, [title, genre, rating, year, synopsis, ticket_price, id]);
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      id: row.id,
      title: row.title,
      genre: row.genre,
      rating: parseFloat(row.rating),
      year: parseInt(row.year, 10),
      synopsis: row.synopsis,
      ticket_price: parseInt(row.ticket_price, 10),
      created_at: row.created_at.toISOString(),
    };
  }

  async delete(id: string): Promise<boolean> {
    const pool = this.getPool();
    const query = `DELETE FROM films WHERE id = $1`;
    const result = await pool.query(query, [id]);
    return (result.rowCount ?? 0) > 0;
  }

  async count(): Promise<number> {
    const pool = this.getPool();
    const query = `SELECT COUNT(*)::int as count FROM films`;
    const result = await pool.query(query);
    return result.rows[0].count;
  }
}

export class PostgresSeatRepository implements SeatRepository {
  private getPool() {
    const pool = getPostgresPool();
    if (!pool) {
      throw new Error('Postgres connection pool is not configured. Check your .env variables.');
    }
    return pool;
  }

  async getByFilmID(filmID: string): Promise<Seat | null> {
    const pool = this.getPool();
    const query = `SELECT id, film_id, booked_seats FROM seats WHERE film_id = $1`;
    const result = await pool.query(query, [filmID]);
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      id: row.id,
      film_id: row.film_id,
      booked_seats: row.booked_seats || [],
    };
  }

  async initialize(filmID: string): Promise<void> {
    const pool = this.getPool();
    const query = `
      INSERT INTO seats (film_id, booked_seats)
      VALUES ($1, '{}')
      ON CONFLICT (film_id) DO NOTHING
    `;
    await pool.query(query, [filmID]);
  }

  async updateBookedSeats(filmID: string, bookedSeats: number[]): Promise<void> {
    const pool = this.getPool();
    const query = `
      INSERT INTO seats (film_id, booked_seats)
      VALUES ($1, $2::int[])
      ON CONFLICT (film_id) 
      DO UPDATE SET booked_seats = EXCLUDED.booked_seats
    `;
    await pool.query(query, [filmID, bookedSeats]);
  }

  async resetBookedSeats(filmID: string): Promise<void> {
    const pool = this.getPool();
    const query = `UPDATE seats SET booked_seats = '{}' WHERE film_id = $1`;
    await pool.query(query, [filmID]);
  }

  async getTotalBookedCount(): Promise<number> {
    const pool = this.getPool();
    const query = `
      SELECT COALESCE(SUM(array_length(booked_seats, 1)), 0)::int as total 
      FROM seats
    `;
    const result = await pool.query(query);
    return result.rows[0].total;
  }

  async getTotalCapacity(): Promise<number> {
    const pool = this.getPool();
    const query = `SELECT COUNT(*)::int * 20 as capacity FROM seats`;
    const result = await pool.query(query);
    return result.rows[0].capacity;
  }
}

import { FnBRepository } from './repository.js';
import { FnBOrder } from './db.js';

export class PostgresFnBRepository implements FnBRepository {
  private getPool() {
    const pool = getPostgresPool();
    if (!pool) {
      throw new Error('Postgres connection pool is not configured. Check your .env variables.');
    }
    return pool;
  }

  async getAll(): Promise<FnBOrder[]> {
    const pool = this.getPool();
    const query = `
      SELECT id, film_id, film_title, seat_number, items, delivery_minute, status, timestamp 
      FROM fnb_orders 
      ORDER BY timestamp DESC
    `;
    const result = await pool.query(query);
    return result.rows.map(row => ({
      id: row.id,
      film_id: row.film_id,
      film_title: row.film_title,
      seat_number: parseInt(row.seat_number, 10),
      items: row.items,
      delivery_minute: parseInt(row.delivery_minute, 10),
      status: row.status as any,
      timestamp: row.timestamp,
    }));
  }

  async create(order: FnBOrder): Promise<FnBOrder> {
    const pool = this.getPool();
    const query = `
      INSERT INTO fnb_orders (id, film_id, film_title, seat_number, items, delivery_minute, status, timestamp)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, film_id, film_title, seat_number, items, delivery_minute, status, timestamp
    `;
    const result = await pool.query(query, [
      order.id,
      order.film_id,
      order.film_title,
      order.seat_number,
      order.items,
      order.delivery_minute,
      order.status,
      order.timestamp,
    ]);
    const row = result.rows[0];
    return {
      id: row.id,
      film_id: row.film_id,
      film_title: row.film_title,
      seat_number: parseInt(row.seat_number, 10),
      items: row.items,
      delivery_minute: parseInt(row.delivery_minute, 10),
      status: row.status as any,
      timestamp: row.timestamp,
    };
  }

  async updateStatus(id: string, status: 'pending' | 'preparing' | 'on_the_way' | 'delivered'): Promise<FnBOrder | null> {
    const pool = this.getPool();
    const query = `
      UPDATE fnb_orders
      SET status = $1
      WHERE id = $2
      RETURNING id, film_id, film_title, seat_number, items, delivery_minute, status, timestamp
    `;
    const result = await pool.query(query, [status, id]);
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      id: row.id,
      film_id: row.film_id,
      film_title: row.film_title,
      seat_number: parseInt(row.seat_number, 10),
      items: row.items,
      delivery_minute: parseInt(row.delivery_minute, 10),
      status: row.status as any,
      timestamp: row.timestamp,
    };
  }

  async delete(id: string): Promise<boolean> {
    const pool = this.getPool();
    const query = `DELETE FROM fnb_orders WHERE id = $1`;
    const result = await pool.query(query, [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
