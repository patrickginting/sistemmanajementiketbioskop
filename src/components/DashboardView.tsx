import React, { useState, useEffect, useCallback } from 'react';
import { api, Film, DashboardStats } from '../services/api';
import StatCard from './StatCard';
import FilmCard from './FilmCard';
import { useAppContext } from '../context/AppContext';

export default function DashboardView() {
  const { setSelectedFilmId, showNotification } = useAppContext();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [films, setFilms] = useState<Film[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [statsRes, filmsRes] = await Promise.all([
        api.getDashboard(),
        api.getFilms(),
      ]);
      
      if (statsRes.success && statsRes.data) {
        setStats(statsRes.data);
      }
      if (filmsRes.success && filmsRes.data) {
        // Show up to 5 films
        setFilms(filmsRes.data.slice(0, 5));
      }
    } catch (e) {
      console.error('Error fetching dashboard data:', e);
      showNotification('Gagal memuat data dashboard', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showNotification]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData(true);
  };

  const handleFilmSelect = (film: Film) => {
    setSelectedFilmId(film.id);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 border-4 border-[#800020] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-white/50 text-sm">Memuat dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Title block */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">🎬 CineAI Dashboard</h1>
          <p className="text-white/50 text-sm mt-1">Statistik Bioskop dan Jadwal Film Hari Ini</p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 text-xs font-semibold bg-white/5 hover:bg-white/10 active:scale-95 transition-all text-white/80 ${refreshing ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {refreshing ? (
            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : '🔄'}
          Refresh
        </button>
      </div>

      {/* Metrics Row */}
      {stats && (
        <div className="flex flex-wrap gap-4">
          <StatCard
            label="Total Film"
            value={stats.total_films}
            accentColor="#800020"
            icon="🎬"
            subtitle="Film aktif terjadwal"
          />
          <StatCard
            label="Kursi Terisi"
            value={stats.total_seats_booked}
            accentColor="#eab308"
            icon="🎟️"
            subtitle={`dari ${stats.total_seats_capacity} kapasitas`}
          />
          <StatCard
            label="Okupansi Total"
            value={`${stats.occupancy_percentage.toFixed(1)}%`}
            accentColor="#22c55e"
            icon="📊"
            progress={stats.occupancy_percentage / 100}
            subtitle="Rasio pemesanan kursi"
          />
        </div>
      )}

      {/* Movies row */}
      <div>
        <h2 className="text-xl font-bold text-white tracking-tight mb-4">Film Terbaru</h2>
        {films.length === 0 ? (
          <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-8 text-center">
            <p className="text-white/40 text-sm">Belum ada jadwal film terdaftar.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {films.map((film) => (
              <FilmCard
                key={film.id}
                film={film}
                onPress={handleFilmSelect}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
