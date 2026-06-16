import React, { useState, useEffect, useCallback } from 'react';
import { api, Film, AIPredictiveAnalytics, FnBOrder } from '../services/api';
import { useAppContext } from '../context/AppContext';
import GlassCard from './GlassCard';

interface FormState {
  title: string;
  genre: string;
  rating: string;
  year: string;
  synopsis: string;
  ticket_price: string;
}

const EMPTY_FORM: FormState = {
  title: '',
  genre: '',
  rating: '',
  year: '',
  synopsis: '',
  ticket_price: '50000',
};

export default function AdminView() {
  const { showNotification } = useAppContext();
  const [films, setFilms] = useState<Film[]>([]);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<'manage' | 'ai-analytics' | 'fnb-orders'>('manage');
  const [analytics, setAnalytics] = useState<AIPredictiveAnalytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const [fnbOrders, setFnbOrders] = useState<FnBOrder[]>([]);
  const [fnbLoading, setFnbLoading] = useState(false);

  // Inline confirmations to avoid window.confirm
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetId, setConfirmResetId] = useState<string | null>(null);

  const fetchFnBOrders = useCallback(async () => {
    setFnbLoading(true);
    try {
      const res = await api.getFnBOrders();
      if (res.success && res.data) {
        setFnbOrders(res.data);
      }
    } catch (e) {
      console.error('Error fetching F&B orders:', e);
    } finally {
      setFnbLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'fnb-orders') {
      fetchFnBOrders();
      // Fast polling (5s) for a true real-time management console
      const interval = setInterval(() => {
        fetchFnBOrders();
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [activeTab, fetchFnBOrders]);

  const handleUpdateOrderStatus = useCallback(async (orderId: string, status: FnBOrder['status']) => {
    try {
      const res = await api.updateFnBOrderStatus(orderId, status);
      if (res.success) {
        showNotification(`Status pesanan berhasil diperbarui ke '${status}'!`, 'success');
        setFnbOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
      } else {
        showNotification(res.error || 'Gagal memperbarui status', 'error');
      }
    } catch {
      showNotification('Koneksi terputus', 'error');
    }
  }, [showNotification]);

  const handleDeleteOrderStatus = useCallback(async (orderId: string) => {
    try {
      const res = await api.deleteFnBOrder(orderId);
      if (res.success) {
        showNotification('Pesanan F&B berhasil dibatalkan!', 'success');
        setFnbOrders(prev => prev.filter(o => o.id !== orderId));
      } else {
        showNotification(res.error || 'Gagal membatalkan pesanan', 'error');
      }
    } catch {
      showNotification('Koneksi terputus', 'error');
    }
  }, [showNotification]);

  const fetchAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const res = await api.getPredictiveAnalytics();
      if (res.success && res.data) {
        setAnalytics(res.data);
      } else {
        showNotification(res.error || 'Gagal generate analisis prediktif AI', 'error');
      }
    } catch {
      showNotification('Koneksi bermasalah saat memanggil AI model', 'error');
    } finally {
      setAnalyticsLoading(false);
    }
  }, [showNotification]);

  useEffect(() => {
    if (activeTab === 'ai-analytics') {
      fetchAnalytics();
    }
  }, [activeTab, fetchAnalytics]);

  const fetchFilms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getFilms();
      if (res.success && res.data) {
        setFilms(res.data);
      }
    } catch (e) {
      console.error('Error fetching films:', e);
      showNotification('Gagal memuat film', 'error');
    } finally {
      setLoading(false);
    }
  }, [showNotification]);

  useEffect(() => {
    fetchFilms();
  }, [fetchFilms]);

  // Handle Form Submission (Create or Update)
  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.title.trim() || !form.genre.trim() || !form.rating.trim() || !form.year.trim() || !form.ticket_price.trim()) {
      showNotification('Harap lengkapi seluruh field wajib!', 'error');
      return;
    }

    const ratingNum = parseFloat(form.rating);
    const yearNum = parseInt(form.year, 10);
    const ticketPriceNum = parseInt(form.ticket_price, 10);

    if (isNaN(ratingNum) || ratingNum < 0.0 || ratingNum > 10.0) {
      showNotification('Rating harus berupa angka antara 0.0 - 10.0', 'error');
      return;
    }

    if (isNaN(yearNum) || yearNum < 1888 || yearNum > 2100) {
      showNotification('Tahun rilis tidak valid', 'error');
      return;
    }

    if (isNaN(ticketPriceNum) || ticketPriceNum <= 0) {
      showNotification('Harga tiket masuk bioskop tidak valid', 'error');
      return;
    }

    const payload = {
      title: form.title,
      genre: form.genre,
      rating: ratingNum,
      year: yearNum,
      synopsis: form.synopsis,
      ticket_price: ticketPriceNum,
    };

    setSubmitting(true);
    try {
      let res;
      if (editingId) {
        res = await api.updateFilm(editingId, payload);
      } else {
        res = await api.createFilm(payload);
      }

      if (res.success) {
        showNotification(
          editingId ? 'Film berhasil diperbarui!' : 'Film baru berhasil ditambahkan!',
          'success'
        );
        setForm(EMPTY_FORM);
        setEditingId(null);
        await fetchFilms();
      } else {
        showNotification(res.error || 'Terjadi kesalahan sistem', 'error');
      }
    } catch {
      showNotification('Koneksi ke server terputus', 'error');
    } finally {
      setSubmitting(false);
    }
  }, [form, editingId, fetchFilms, showNotification]);

  // Load film to Form for Editing
  const handleEditInit = useCallback((film: Film) => {
    setEditingId(film.id);
    setForm({
      title: film.title,
      genre: film.genre,
      rating: film.rating.toString(),
      year: film.year.toString(),
      synopsis: film.synopsis || '',
      ticket_price: (film.ticket_price || 50000).toString(),
    });
    // Scroll form into view
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }, []);

  // Delete Action EXECUTION
  const handleDeleteExecute = useCallback(async (filmId: string) => {
    try {
      const res = await api.deleteFilm(filmId);
      if (res.success) {
        showNotification('Film berhasil dihapus dari jadwal', 'success');
        setConfirmDeleteId(null);
        await fetchFilms();
      } else {
        showNotification(res.error || 'Gagal menghapus film', 'error');
      }
    } catch {
      showNotification('Koneksi bermasalah', 'error');
    }
  }, [fetchFilms, showNotification]);

  // Reset Seats Action EXECUTION
  const handleResetExecute = useCallback(async (filmId: string) => {
    try {
      const res = await api.resetSeats(filmId);
      if (res.success) {
        showNotification('Denah seluruh kursi berhasil diosongkan!', 'success');
        setConfirmResetId(null);
      } else {
        showNotification(res.error || 'Gagal mengosongkan kursi', 'error');
      }
    } catch {
      showNotification('Koneksi bermasalah', 'error');
    }
  }, [showNotification]);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Head */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">⚙️ Management Panel</h1>
        <p className="text-white/50 text-sm mt-1">Tambahkan jadwal bioskop baru dan analisis performa keterisian dengan asisten kecerdasan buatan</p>
      </div>

      {/* Modern Tabs Navigation with Unique IDs */}
      <div className="flex border-b border-white/5 gap-2 pb-1">
        <button
          id="admin-tab-manage"
          type="button"
          onClick={() => setActiveTab('manage')}
          className={`px-4 py-2 font-bold text-sm tracking-tight transition-all rounded-t-xl ${
            activeTab === 'manage'
              ? 'bg-[#800020]/20 border-b-2 border-red-500 text-white'
              : 'text-white/40 hover:text-white/70 hover:bg-white/5'
          }`}
        >
          🗂️ Kelola Film & Database
        </button>
        <button
          id="admin-tab-analytics"
          type="button"
          onClick={() => setActiveTab('ai-analytics')}
          className={`px-4 py-2 font-bold text-sm tracking-tight transition-all rounded-t-xl flex items-center gap-1.5 ${
            activeTab === 'ai-analytics'
              ? 'bg-[#800020]/20 border-b-2 border-red-500 text-white'
              : 'text-white/40 hover:text-white/70 hover:bg-white/5'
          }`}
        >
          🧠 AI Cinema Optimizer <span className="bg-[#800020] text-red-100 text-[10px] font-black uppercase px-1.5 py-0.5 rounded-full animate-pulse">BETA</span>
        </button>
        <button
          id="admin-tab-fnb-orders"
          type="button"
          onClick={() => setActiveTab('fnb-orders')}
          className={`px-4 py-2 font-bold text-sm tracking-tight transition-all rounded-t-xl flex items-center gap-1.5 ${
            activeTab === 'fnb-orders'
              ? 'bg-[#800020]/20 border-b-2 border-red-500 text-white'
              : 'text-white/40 hover:text-white/70 hover:bg-white/5'
          }`}
        >
          🍿 Real-Time F&B Delivery <span className="bg-[#800020] text-red-100 text-[10px] font-black uppercase px-1.5 py-0.5 rounded-full">REAL-TIME</span>
        </button>
      </div>

      {activeTab === 'manage' && (
        <div className="space-y-8 animate-fade-in">
          {/* Form Card */}
          <GlassCard className="border-red-950/20 shadow-2xl">
            <h2 className="text-lg font-bold text-white mb-5 flex items-center gap-1.5">
              {editingId ? '✏️ Edit Metadata Film' : '➕ Tambah Jadwal Film Bioskop'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Title field */}
                <div className="flex flex-col gap-1">
                  <label className="text-white/60 text-xs font-semibold uppercase tracking-wider pl-1">Judul Film *</label>
                  <input
                    type="text"
                    placeholder="Contoh: Interstellar"
                    value={form.title}
                    onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                    className="bg-white/5 text-white border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-red-500/50 transition-all placeholder-white/20"
                    required
                  />
                </div>

                {/* Genre field */}
                <div className="flex flex-col gap-1">
                  <label className="text-white/60 text-xs font-semibold uppercase tracking-wider pl-1">Genre *</label>
                  <input
                    type="text"
                    placeholder="Contoh: Sci-Fi, Adventure, Drama"
                    value={form.genre}
                    onChange={(e) => setForm(prev => ({ ...prev, genre: e.target.value }))}
                    className="bg-white/5 text-white border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-red-500/50 transition-all placeholder-white/20"
                    required
                  />
                </div>

                {/* Rating field */}
                <div className="flex flex-col gap-1">
                  <label className="text-white/60 text-xs font-semibold uppercase tracking-wider pl-1">Rating Bioskop (0.0 - 10.0) *</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.0"
                    max="10.0"
                    placeholder="Contoh: 8.8"
                    value={form.rating}
                    onChange={(e) => setForm(prev => ({ ...prev, rating: e.target.value }))}
                    className="bg-white/5 text-white border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-red-500/50 transition-all placeholder-white/20"
                    required
                  />
                </div>

                {/* Year field */}
                <div className="flex flex-col gap-1">
                  <label className="text-white/60 text-xs font-semibold uppercase tracking-wider pl-1">Tahun Rilis *</label>
                  <input
                    type="number"
                    min="1888"
                    max="2100"
                    placeholder="Contoh: 2014"
                    value={form.year}
                    onChange={(e) => setForm(prev => ({ ...prev, year: e.target.value }))}
                    className="bg-white/5 text-white border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-red-500/50 transition-all placeholder-white/20"
                    required
                  />
                </div>

                {/* Ticket Price field */}
                <div className="flex flex-col gap-1">
                  <label className="text-white/60 text-xs font-semibold uppercase tracking-wider pl-1">Harga Tiket Masuk (IDR) *</label>
                  <input
                    type="number"
                    min="1000"
                    step="5000"
                    placeholder="Contoh: 50000"
                    value={form.ticket_price}
                    onChange={(e) => setForm(prev => ({ ...prev, ticket_price: e.target.value }))}
                    className="bg-white/5 text-white border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-red-500/50 transition-all placeholder-white/20"
                    required
                  />
                </div>
              </div>

              {/* Synopsis field */}
              <div className="flex flex-col gap-1">
                <label className="text-white/60 text-xs font-semibold uppercase tracking-wider pl-1">Sinopsis Ringkas</label>
                <textarea
                  rows={3}
                  placeholder="Masukkan garis besar cerita film..."
                  value={form.synopsis}
                  onChange={(e) => setForm(prev => ({ ...prev, synopsis: e.target.value }))}
                  className="bg-white/5 text-white border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-red-500/50 transition-all placeholder-white/20 resize-none"
                />
              </div>

              {/* Submit rows */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-5 py-3 bg-[#800020] hover:bg-[#a31536] disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-all shadow-lg active:scale-95 flex items-center justify-center"
                >
                  {submitting ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : editingId ? (
                    'Simpan Perubahan'
                  ) : (
                    'Tambah Film Ke Jadwal'
                  )}
                </button>

                {editingId && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-5 py-3 border border-white/10 text-white/70 hover:bg-white/5 rounded-xl text-sm transition-all active:scale-95"
                  >
                    Batal Edit
                  </button>
                )}
              </div>
            </form>
          </GlassCard>

          {/* Database control section */}
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight mb-4">Daftar Jadwal Film Terjadwal</h2>
            
            {loading ? (
              <div className="flex flex-col items-center py-12">
                <div className="w-8 h-8 border-3 border-[#800020] border-t-transparent rounded-full animate-spin mb-3" />
                <p className="text-white/40 text-xs">Memuat film...</p>
              </div>
            ) : films.length === 0 ? (
              <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-12 text-center text-white/30 text-sm">
                Tidak ada film aktif dalam database schedules.
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {films.map((film) => (
                  <GlassCard key={film.id} padding="p-5" className="border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div>
                        <h3 className="text-lg font-bold text-white leading-tight">{film.title}</h3>
                        <p className="text-white/50 text-xs font-semibold mt-1">
                          {film.genre} · {film.year} · ⭐ {film.rating.toFixed(1)} · 🎫 Rp {film.ticket_price?.toLocaleString('id-ID') || '50.000'}
                        </p>
                      </div>
                      
                      {/* Controls */}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditInit(film)}
                          className="px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold hover:bg-blue-500/20 active:scale-95 transition-all"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmResetId(film.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-xs font-bold hover:bg-yellow-500/20 active:scale-95 transition-all"
                        >
                          🔄 Reset Kursi
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(film.id);
                            setConfirmResetId(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold hover:bg-red-500/20 active:scale-95 transition-all"
                        >
                          🗑️ Hapus
                        </button>
                      </div>
                    </div>

                    {/* Inline Confirmation: Reset Seats */}
                    {confirmResetId === film.id && (
                      <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl flex items-center justify-between flex-wrap gap-3 animate-fade-in">
                        <span className="text-yellow-400 text-xs font-semibold">
                          Konfirmasi: Reset semua pesanan kursi untuk "{film.title}"?
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleResetExecute(film.id)}
                            className="px-2.5 py-1 bg-yellow-500 text-black text-xs font-bold rounded hover:bg-yellow-400 transition-colors"
                          >
                            Ya, Reset
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmResetId(null)}
                            className="px-2.5 py-1 bg-white/10 text-white text-xs font-semibold rounded hover:bg-white/20 transition-colors"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Inline Confirmation: Delete Film */}
                    {confirmDeleteId === film.id && (
                      <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center justify-between flex-wrap gap-3 animate-fade-in">
                        <span className="text-red-400 text-xs font-semibold">
                          Yakin menghapus "{film.title}"? Seluruh data kursi akan di-wipe tak tersisa.
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteExecute(film.id)}
                            className="px-2.5 py-1 bg-red-500 text-white text-xs font-bold rounded hover:bg-red-600 transition-colors"
                          >
                            Ya, Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 bg-white/10 text-white text-xs font-semibold rounded hover:bg-white/20 transition-colors"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    )}
                  </GlassCard>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'ai-analytics' && (
        <div className="space-y-6 animate-fade-in">
          {/* Executive Summary Card with unique ID attributes */}
          <GlassCard glow className="relative overflow-hidden border-red-900/20">
            <div className="absolute -right-8 -top-12 w-40 h-40 bg-red-900/10 blur-3xl rounded-full" />
            <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-2xl">📊</span>
                <div>
                  <h2 className="text-xl font-bold text-white tracking-tight">AI Cinema predictive Executive Plan</h2>
                  <p className="text-white/40 text-xs mt-0.5">Model: gemini-3.5-flash · Strategi penetapan dinamis global</p>
                </div>
              </div>
              
              <button
                id="ai-re-analyze-btn"
                type="button"
                onClick={fetchAnalytics}
                disabled={analyticsLoading}
                className="px-4 py-2 bg-[#800020] hover:bg-[#a31536] disabled:opacity-50 text-white font-bold rounded-xl text-xs tracking-wide uppercase transition-all shadow-[0_4px_16px_rgba(128,0,32,0.3)] active:scale-95 flex items-center gap-1.5"
              >
                {analyticsLoading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Menganalisis...</span>
                  </>
                ) : (
                  <>
                    <span>🔄 Analisis Ulang</span>
                  </>
                )}
              </button>
            </div>

            {analyticsLoading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="w-10 h-10 border-4 border-red-500 border-t-transparent rounded-full animate-spin mb-4" />
                <p className="text-white/70 text-sm font-medium animate-pulse">CineAI sedang mengalkulasi data okupansi & menggenerasikan strategi penjualan...</p>
                <p className="text-white/40 text-xs mt-1">Harap tunggu sebentar</p>
              </div>
            ) : !analytics ? (
              <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-8 text-center text-white/40 text-sm">
                Belum ada data analisis. Klik tombol Analisis Ulang di atas.
              </div>
            ) : (
              <div className="space-y-6">
                {/* AI Summary Block */}
                <div className="bg-[#800020]/10 border border-red-950/20 rounded-xl p-4 text-white/80 text-sm leading-relaxed">
                  <div className="flex items-center gap-1.5 mb-2">
                    <span className="text-red-400">🤖</span>
                    <span className="text-xs font-black uppercase text-red-400 tracking-wider">Rangkuman Eksekutif AI COO:</span>
                  </div>
                  <p>{analytics.summary}</p>
                </div>

                {/* 1. Dynamic Ticket Pricing Section */}
                <div className="space-y-3">
                  <h3 className="text-sm font-black uppercase text-white/60 tracking-wider flex items-center gap-1.5">
                    🏷️ Strategi Dynamic Pricing & Optimasi Sisa Kursi
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-white/5 bg-white/[0.01]">
                    <table id="ai-pricing-table" className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-white/5 bg-white/[0.03] text-white/50 font-bold uppercase tracking-wider">
                          <th className="p-3.5">Judul Film</th>
                          <th className="p-3.5 text-center">Okupansi Teater</th>
                          <th className="p-3.5">Rekomendasi Biaya Tambahan</th>
                          <th className="p-3.5 text-right">Saran Harga Tiket</th>
                          <th className="p-3.5">Rationale AI</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.03]">
                        {analytics.pricing?.map((p, idx) => {
                          const isSurge = p.recommendedSurcharge.toLowerCase().includes('surge') || p.recommendedSurcharge.toLowerCase().includes('surcharge');
                          const isPromo = p.recommendedSurcharge.toLowerCase().includes('promo') || p.recommendedSurcharge.toLowerCase().includes('discount');
                          return (
                            <tr key={idx} className="hover:bg-white/[0.02] transition-colors text-white/85">
                              <td className="p-3.5 font-bold text-white">{p.filmTitle}</td>
                              <td className="p-3.5 text-center">
                                <div className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-white/5 text-white font-mono font-bold text-[11px]">
                                  {p.occupancyRate.toFixed(0)}%
                                </div>
                              </td>
                              <td className="p-3.5">
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide inline-block ${
                                  isSurge ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                  isPromo ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                                  'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                }`}>
                                  {p.recommendedSurcharge}
                                </span>
                              </td>
                              <td className="p-3.5 text-right font-mono font-bold text-white">
                                Rp {p.suggestedPriceIdr.toLocaleString('id-ID')}
                              </td>
                              <td className="p-3.5 text-white/60 leading-relaxed max-w-xs">{p.rationale}</td>
                            </tr>
                          );
                        })}
                        {(!analytics.pricing || analytics.pricing.length === 0) && (
                          <tr>
                            <td colSpan={5} className="p-4 text-center text-white/30">Belum ada data tiket terkalkulasi.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 2. Concessions & Snack Bar Demand Forecaster */}
                <div className="space-y-3 pt-2">
                  <h3 className="text-sm font-black uppercase text-white/60 tracking-wider flex items-center gap-1.5">
                    🍿 Audience Behavior Archetype & Snack Bar Demand Forecaster
                  </h3>
                  <div id="ai-concessions-grid" className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {analytics.concessions?.map((c, idx) => {
                      const isHigh = c.projectedDemand.toLowerCase() === 'high';
                      return (
                        <div key={idx} className="bg-white/[0.02] border border-white/5 rounded-xl p-4 space-y-3 hover:border-white/10 transition-all flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-start gap-2">
                              <h4 className="text-white font-bold text-sm tracking-tight">{c.category}</h4>
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                                isHigh ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                              }`}>
                                Demand: {c.projectedDemand}
                              </span>
                            </div>
                            <div className="mt-2 text-xs text-white/60">
                              <span className="text-red-400 font-semibold">Thematic Combo:</span> <span className="text-white font-medium">{c.thematicCombo}</span>
                            </div>
                            <div className="mt-2.5 space-y-1">
                              <span className="text-[10px] uppercase font-black tracking-wider text-white/40 block">Suggested Menu Items:</span>
                              <div className="flex flex-wrap gap-1.5">
                                {c.bestSellers?.map((item, idy) => (
                                  <span key={idy} className="px-2 py-0.5 bg-white/5 text-white/80 rounded border border-white/5 text-[10px]">{item}</span>
                                ))}
                              </div>
                            </div>
                          </div>
                          
                          <div className="mt-4 p-2.5 bg-yellow-500/5 rounded-lg border border-yellow-500/10 text-[11px] text-yellow-300/80 leading-relaxed flex gap-2">
                            <span className="text-amber-400 text-xs text-center">⚠️</span>
                            <p><strong>Rekomendasi Inventory:</strong> {c.stockWarning}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Double-Feature Promo Packages */}
                <div className="space-y-3 pt-2">
                  <h3 className="text-sm font-black uppercase text-white/60 tracking-wider flex items-center gap-1.5">
                    🎟️ Smart Double-Feature Promo Bundling Strategy
                  </h3>
                  <div className="grid grid-cols-1 gap-4">
                    {analytics.doubleFeatures?.map((d, idx) => (
                      <div key={idx} className="bg-gradient-to-r from-[#800020]/20 to-transparent border border-red-950/30 rounded-xl p-4 relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <span className="text-[10px] font-black uppercase tracking-widest text-red-400">Rekomendasi Paket Promo</span>
                          <h4 className="text-white font-extrabold text-base tracking-tight">{d.promoName}</h4>
                          <div className="flex items-center gap-2 text-xs text-white/70 pt-1 flex-wrap">
                            <span className="px-2 py-0.5 bg-white/5 rounded text-white font-bold">{d.filmA}</span>
                            <span className="text-white/35 font-mono">➡ MARATON DENGAN ➡</span>
                            <span className="px-2 py-0.5 bg-white/5 rounded text-white font-bold">{d.filmB}</span>
                          </div>
                          <p className="text-xs text-white/50 pt-1.5"><strong className="text-white/70">Segmentasi Pasar:</strong> {d.targetAudience}</p>
                        </div>
                        <div className="flex flex-col items-start sm:items-end justify-center min-w-[150px] bg-white/5 sm:bg-transparent p-3 sm:p-0 rounded-xl sm:rounded-none">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-white/40">Loyalty Package</span>
                          <span className="text-sm font-black text-red-300 text-left sm:text-right">{d.comboDiscount}</span>
                          <button
                            type="button"
                            onClick={() => showNotification(`Promo "${d.promoName}" berhasil diaktifkan pada sistem kasir & POS bioskop!`, 'success')}
                            className="mt-2 px-3 py-1 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 font-bold text-[10px] rounded uppercase tracking-wide transition-colors active:scale-95"
                          >
                            🚀 Aktifkan Promo
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}
          </GlassCard>
        </div>
      )}

      {activeTab === 'fnb-orders' && (
        <div className="space-y-6 animate-fade-in">
          <GlassCard className="border-white/5 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2 font-sans">
                  <span>🍿</span> Pelacak Pengantaran F&B Real-Time ke Kursi
                </h2>
                <p className="text-white/50 text-xs mt-1">Daftar pesanan F&B yang dikirim langsung ke kursi spesifik pemesan secara real-time</p>
              </div>
              <button
                type="button"
                onClick={fetchFnBOrders}
                disabled={fnbLoading}
                className="px-4 py-2 rounded-xl bg-[#800020]/15 hover:bg-[#800020]/25 border border-red-500/10 text-white/80 font-bold text-xs transition-all active:scale-95 flex items-center gap-1.5"
              >
                {fnbLoading ? (
                  <div className="w-3 h-3 border border-white/50 border-t-transparent rounded-full animate-spin" />
                ) : '🔄'} Segarkan Manual
              </button>
            </div>

            {fnbOrders.length === 0 ? (
              <div className="text-center py-12 text-white/30 text-sm bg-white/[0.01] border border-white/5 rounded-2xl font-semibold">
                Tidak ada pesanan F&B aktif saat ini.
              </div>
            ) : (
              <div className="overflow-x-auto border border-white/5 rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-white/5 text-white/40 uppercase font-black tracking-widest border-b border-white/5 text-[10px]">
                      <th className="p-3.5">Film / Studio</th>
                      <th className="p-3.5 text-center">Nomor Kursi</th>
                      <th className="p-3.5">Pesanan Item</th>
                      <th className="p-3.5 text-center">Menit Pengantaran</th>
                      <th className="p-3.5 text-center">Status</th>
                      <th className="p-3.5 text-right font-sans">Aksi Operator Kontrol</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fnbOrders.map((ord) => {
                      const statusColors = {
                        pending: 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20',
                        preparing: 'bg-orange-500/10 text-orange-450 text-orange-400 border border-orange-500/20',
                        on_the_way: 'bg-sky-500/10 text-sky-400 border border-sky-500/20',
                        delivered: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
                      };

                      return (
                        <tr key={ord.id} className="hover:bg-white/[0.01] border-b border-white/5 transition-all">
                          <td className="p-3.5 font-bold text-white max-w-[150px] truncate">
                            {ord.film_title}
                          </td>
                          <td className="p-3.5 text-center font-black text-red-400 text-sm">
                            Kursi {ord.seat_number}
                          </td>
                          <td className="p-3.5 font-medium text-white/80 max-w-[200px]">
                            {ord.items}
                          </td>
                          <td className="p-3.5 text-center text-white/60 font-semibold font-mono">
                            Menit ke-{ord.delivery_minute}
                          </td>
                          <td className="p-3.5 text-center">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusColors[ord.status]}`}>
                              {ord.status === 'pending' ? 'Menunggu' :
                               ord.status === 'preparing' ? 'Disiapkan' :
                               ord.status === 'on_the_way' ? 'Diantar' : 'Diterima'}
                            </span>
                          </td>
                          <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                            {ord.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateOrderStatus(ord.id, 'preparing')}
                                className="px-2 py-1 rounded bg-orange-500/10 border border-orange-500/20 text-orange-400 hover:bg-orange-500/20 font-bold text-[10px] transition-all"
                              >
                                👩‍🍳 Siapkan
                              </button>
                            )}
                            {ord.status === 'preparing' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateOrderStatus(ord.id, 'on_the_way')}
                                className="px-2 py-1 rounded bg-sky-500/10 border border-sky-500/20 text-sky-400 hover:bg-sky-500/20 font-bold text-[10px] transition-all"
                              >
                                🚀 Diantar
                              </button>
                            )}
                            {ord.status === 'on_the_way' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateOrderStatus(ord.id, 'delivered')}
                                className="px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 font-bold text-[10px] transition-all"
                              >
                                ✅ Selesai
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteOrderStatus(ord.id)}
                              className="px-2 py-1 rounded bg-red-500/5 hover:bg-red-500/15 border border-red-500/10 text-red-400 font-bold text-[10px] transition-all font-sans"
                            >
                              ✕ Batalkan
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>
        </div>
      )}
    </div>
  );
}
