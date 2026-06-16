export interface Film {
  id: string;
  title: string;
  genre: string;
  rating: number;
  year: number;
  synopsis: string;
  ticket_price?: number;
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

export interface Seat {
  id: string;
  film_id: string;
  booked_seats: number[];
}

export interface DashboardStats {
  total_films: number;
  total_seats_booked: number;
  total_seats_capacity: number;
  occupancy_percentage: number;
}

export interface APIResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<APIResponse<T>> {
  try {
    const response = await fetch(path, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });
    
    const text = await response.text();
    let json: any;
    try {
      json = text ? JSON.parse(text) : {};
    } catch (parseError: any) {
      console.error(`Failed to parse response from ${path}:`, text, parseError);
      return {
        success: false,
        message: 'Format respon dari server tidak valid.',
        error: parseError.message || 'Error parsing JSON'
      };
    }
    return json;
  } catch (e: any) {
    console.error(`API Request to ${path} failed:`, e);
    return {
      success: false,
      message: 'Gagal menghubungi server.',
      error: e.message || 'Kesalahan jaringan'
    };
  }
}

export const api = {
  getDashboard: () => apiRequest<DashboardStats>('/api/dashboard'),
  getFilms: () => apiRequest<Film[]>('/api/films'),
  getFilm: (id: string) => apiRequest<Film>(`/api/films/${id}`),
  createFilm: (data: Omit<Film, 'id'>) => 
    apiRequest<Film>('/api/films', { 
      method: 'POST', 
      body: JSON.stringify(data) 
    }),
  updateFilm: (id: string, data: Partial<Omit<Film, 'id'>>) => 
    apiRequest<Film>(`/api/films/${id}`, { 
      method: 'PUT', 
      body: JSON.stringify(data) 
    }),
  deleteFilm: (id: string) => 
    apiRequest<null>(`/api/films/${id}`, { 
      method: 'DELETE' 
    }),
  getSeats: (filmId: string) => apiRequest<Seat>(`/api/seats/${filmId}`),
  bookSeats: (filmId: string, seatNumbers: number[]) =>
    apiRequest<Seat>(`/api/seats/${filmId}/book`, { 
      method: 'POST', 
      body: JSON.stringify({ seat_numbers: seatNumbers }) 
    }),
  resetSeats: (filmId: string) => 
    apiRequest<Seat>(`/api/seats/${filmId}/reset`, { 
      method: 'POST' 
    }),
  getFnBOrders: () => apiRequest<FnBOrder[]>('/api/fnb-orders'),
  createFnBOrder: (data: Omit<FnBOrder, 'id' | 'timestamp'>) =>
    apiRequest<FnBOrder>('/api/fnb-orders', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  updateFnBOrderStatus: (id: string, status: FnBOrder['status']) =>
    apiRequest<FnBOrder>(`/api/fnb-orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    }),
  deleteFnBOrder: (id: string) =>
    apiRequest<null>(`/api/fnb-orders/${id}`, {
      method: 'DELETE'
    }),
  aiRecommend: (prompt: string) =>
    apiRequest<{ recommendation: string }>('/api/ai/recommend', { 
      method: 'POST', 
      body: JSON.stringify({ prompt }) 
    }),
  getPredictiveAnalytics: () =>
    apiRequest<AIPredictiveAnalytics>('/api/ai/predictive-analytics'),
};

export interface AIPredictionSeatStrategy {
  filmId: string;
  filmTitle: string;
  occupancyRate: number;
  recommendedSurcharge: string;
  suggestedPriceIdr: number;
  rationale: string;
}

export interface AIPredictionConcession {
  category: string;
  thematicCombo: string;
  projectedDemand: string;
  bestSellers: string[];
  stockWarning: string;
}

export interface AIPredictionDoubleFeature {
  promoName: string;
  filmA: string;
  filmB: string;
  comboDiscount: string;
  targetAudience: string;
}

export interface AIPredictiveAnalytics {
  pricing: AIPredictionSeatStrategy[];
  concessions: AIPredictionConcession[];
  doubleFeatures: AIPredictionDoubleFeature[];
  summary: string;
}
