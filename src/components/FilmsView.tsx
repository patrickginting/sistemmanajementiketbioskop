import React, { useState, useEffect, useCallback } from 'react';
import { api, Film } from '../services/api';
import { useAppContext } from '../context/AppContext';
import GlassCard from './GlassCard';
import FilmCard from './FilmCard';

export default function FilmsView() {
  const { setSelectedFilmId, showNotification } = useAppContext();
  const [films, setFilms] = useState<Film[]>([]);
  const [loading, setLoading] = useState(true);
  
  // AI assistant states
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [showAiResult, setShowAiResult] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.getFilms();
        if (res.success && res.data) {
          setFilms(res.data);
        }
      } catch (e) {
        console.error('Error fetching films:', e);
        showNotification('Gagal memuat daftar film', 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, [showNotification]);

  // Handle AI Submission
  const handleAiSubmit = useCallback(async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!aiPrompt.trim()) return;

    setAiLoading(true);
    setShowAiResult(false);
    
    try {
      const res = await api.aiRecommend(aiPrompt);
      if (res.success && res.data?.recommendation) {
        setAiResult(res.data.recommendation);
        setShowAiResult(true);
      } else {
        showNotification(res.error || 'Gagal mendapatkan rekomendasi AI', 'error');
      }
    } catch {
      showNotification('Gagal menghubungi asisten AI', 'error');
    } finally {
      setAiLoading(false);
    }
  }, [aiPrompt, showNotification]);

  const handleFilmSelect = (film: Film) => {
    setSelectedFilmId(film.id);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page Title */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">🎬 Daftar Film</h1>
        <p className="text-white/50 text-sm mt-1">Cari, pilih film terfavorit, dan amankan kursimu</p>
      </div>

      {/* CineAI Assistant Bar */}
      <GlassCard glow className="relative overflow-hidden">
        {/* Subtle decorative mesh background */}
        <div className="absolute -right-4 -top-12 w-32 h-32 bg-[#800020]/20 blur-3xl rounded-full" />
        
        <div className="flex items-center gap-2 mb-1">
          <span className="text-lg">✨</span>
          <h2 className="text-lg font-bold text-white">CineAI Assistant</h2>
        </div>
        <p className="text-white/50 text-xs mb-4">Tanyakan rekomendasi film pintar berdasarkan preferensimu</p>
        
        <form onSubmit={handleAiSubmit} className="flex gap-2">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Contoh: Rekomendasikan film action bernilai rating tinggi..."
            className="flex-1 bg-white/5 text-white placeholder-white/30 border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-red-500/50 transition-all"
            disabled={aiLoading}
          />
          <button
            type="submit"
            disabled={aiLoading || !aiPrompt.trim()}
            className="px-5 bg-[#800020] hover:bg-[#a31536] disabled:opacity-50 disabled:hover:bg-[#800020] text-white font-semibold rounded-xl text-sm transition-all shadow-[0_4px_16px_rgba(128,0,32,0.3)] active:scale-95 flex items-center justify-center min-w-[70px]"
          >
            {aiLoading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : '➔'}
          </button>
        </form>

        {/* AI Result Text Bubble */}
        {showAiResult && (
          <div className="mt-4 bg-[#800020]/10 border border-red-950/20 rounded-xl p-4 relative animate-fade-in text-sm leading-relaxed text-white/80">
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-black uppercase text-red-400 tracking-wider">🤖 Hasil Rekomendasi:</span>
              <button 
                type="button" 
                onClick={() => setShowAiResult(false)}
                className="text-white/30 hover:text-white/60 text-xs tracking-tight font-medium"
              >
                Tutup
              </button>
            </div>
            {/* Split newline to render clean list formatted elements */}
            <div className="space-y-2 whitespace-pre-wrap font-sans text-white/95">
              {aiResult}
            </div>
          </div>
        )}
      </GlassCard>

      {/* Film List */}
      <div>
        <h2 className="text-xl font-bold text-white tracking-tight mb-4">Semua Jadwal Film</h2>
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="w-10 h-10 border-4 border-[#800020] border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-white/40 text-xs">Memuat daftar film...</p>
          </div>
        ) : films.length === 0 ? (
          <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-8 text-center">
            <p className="text-white/40 text-sm">Belum ada film yang dimasukkan. Silakan tambahkan lewat Panel Admin.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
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
