import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api, Film, Seat } from '../services/api';
import { useAppContext } from '../context/AppContext';
import SeatGrid from './SeatGrid';
import CinemaScreen from './CinemaScreen';
import GlassCard from './GlassCard';

export default function SeatBookingView() {
  const { selectedFilmId, setSelectedFilmId, showNotification } = useAppContext();
  const [film, setFilm] = useState<Film | null>(null);
  const [seat, setSeat] = useState<Seat | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  // F&B state
  const [includeFnb, setIncludeFnb] = useState(false);
  const [fnbCart, setFnbCart] = useState<{ [key: string]: number }>({
    '🍿 Popcorn Caramel Premium': 0,
    '🥤 Coca Cola Cold': 0,
    '🧀 Crunchy Cheesy Nachos': 0,
    '🍋 Lemon Tea Freeze': 0,
  });
  const [deliveryMinute, setDeliveryMinute] = useState(15);
  const [deliverySeat, setDeliverySeat] = useState<number | ''>('');

  const fnbPrices: { [key: string]: number } = {
    '🍿 Popcorn Caramel Premium': 35000,
    '🥤 Coca Cola Cold': 15000,
    '🧀 Crunchy Cheesy Nachos': 40000,
    '🍋 Lemon Tea Freeze': 18000,
  };

  // Sync delivery seat selection
  useEffect(() => {
    if (selectedSeats.length > 0) {
      setDeliverySeat(selectedSeats[0]);
    } else {
      setDeliverySeat('');
    }
  }, [selectedSeats]);

  const fnbTotal = useMemo(() => {
    if (!includeFnb) return 0;
    return Object.entries(fnbCart).reduce((sum, [item, qty]) => {
      return sum + qty * (fnbPrices[item] || 0);
    }, 0);
  }, [includeFnb, fnbCart]);

  const fetchFilmAndSeats = useCallback(async () => {
    if (!selectedFilmId) return;
    setLoading(true);
    try {
      const [filmRes, seatRes] = await Promise.all([
        api.getFilm(selectedFilmId),
        api.getSeats(selectedFilmId),
      ]);
      
      if (filmRes.success && filmRes.data) {
        setFilm(filmRes.data);
      } else {
        showNotification(filmRes.error || 'Gagal memuat film', 'error');
      }

      if (seatRes.success && seatRes.data) {
        setSeat(seatRes.data);
      } else {
        showNotification(seatRes.error || 'Gagal memuat denah kursi', 'error');
      }
    } catch (e) {
      console.error('Error fetching film or seat data:', e);
      showNotification('Gagal terhubung ke server', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedFilmId, showNotification]);

  useEffect(() => {
    fetchFilmAndSeats();
  }, [fetchFilmAndSeats]);

  // Stable toggle handler
  const handleSeatToggle = useCallback((seatNumber: number) => {
    setSelectedSeats((prev) =>
      prev.includes(seatNumber)
        ? prev.filter((n) => n !== seatNumber)
        : [...prev, seatNumber]
    );
  }, []);

  // useMemo: Calculate available count stably
  const availableCount = useMemo(() => {
    if (!seat) return 20;
    return Math.max(0, 20 - (seat.booked_seats?.length || 0));
  }, [seat]);

  // Execute Seat Booking and F&B Placement
  const handleBooking = useCallback(async () => {
    if (!selectedFilmId) return;
    if (selectedSeats.length === 0) {
      showNotification('Silakan pilih minimal satu kursi terlebih dahulu!', 'error');
      return;
    }

    setBooking(true);
    try {
      // Sort selection ascending as defined in specifications
      const sortedSeats = [...selectedSeats].sort((a, b) => a - b);
      const res = await api.bookSeats(selectedFilmId, sortedSeats);
      
      if (res.success && res.data) {
        setSeat(res.data);
        
        // Handle F&B creation if checked
        const orderedItems = Object.entries(fnbCart)
          .filter(([_, qty]) => qty > 0)
          .map(([item, qty]) => `${qty}x ${item}`)
          .join(', ');

        if (includeFnb && orderedItems && deliverySeat) {
          try {
            await api.createFnBOrder({
              film_id: selectedFilmId,
              film_title: film?.title || 'Unknown Film',
              seat_number: Number(deliverySeat),
              items: orderedItems,
              delivery_minute: deliveryMinute,
              status: 'pending',
            });
            showNotification(`🎉 Berhasil memesan ${sortedSeats.length} kursi & menjadwalkan antar F&B ke Kursi ${deliverySeat}!`, 'success');
          } catch (err) {
            console.error('F&B order failed:', err);
            showNotification(`🎉 Kursi dipesan, namun gagal menjadwalkan F&B.`, 'error');
          }
        } else {
          showNotification(`🎉 Berhasil memesan ${sortedSeats.length} kursi!`, 'success');
        }

        setSelectedSeats([]);
        setIncludeFnb(false);
        setFnbCart({
          '🍿 Popcorn Caramel Premium': 0,
          '🥤 Coca Cola Cold': 0,
          '🧀 Crunchy Cheesy Nachos': 0,
          '🍋 Lemon Tea Freeze': 0,
        });
      } else {
        showNotification(res.error || 'Terjadi kesalahan saat memesan', 'error');
      }
    } catch {
      showNotification('Koneksi internet bermasalah', 'error');
    } finally {
      setBooking(false);
    }
  }, [selectedFilmId, selectedSeats, showNotification, includeFnb, fnbCart, deliverySeat, deliveryMinute, film]);

  const handleBack = () => {
    setSelectedFilmId(null);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 border-4 border-[#800020] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-white/40 text-sm font-semibold">Memuat denah kursi bioskop...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in pl-1 pr-1">
      {/* Return Head Links */}
      <button
        type="button"
        onClick={handleBack}
        className="text-sm font-semibold text-[#800020] hover:text-[#a31536] flex items-center gap-1.5 transition-colors focus:outline-none"
      >
        ← Kembali ke Daftar Film
      </button>

      {/* Film Detail Card */}
      {film && (
        <GlassCard padding="p-5 flex flex-col md:flex-row gap-5" className="border-red-950/10">
          <div className="w-16 h-20 bg-[#800020] rounded-xl flex items-center justify-center text-white font-extrabold text-2xl self-start md:self-center">
            {film.title.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 space-y-1">
            <h1 className="text-2xl font-black text-white leading-tight">{film.title}</h1>
            <p className="text-white/60 text-xs font-semibold">
              {film.genre} · {film.year} · ⭐ {film.rating.toFixed(1)} · 🎫 Rp {film.ticket_price?.toLocaleString('id-ID') || '50.000'} / Tiket
            </p>
            {film.synopsis && (
              <p className="text-white/40 text-sm leading-relaxed pt-2 line-clamp-3 md:line-clamp-none">
                {film.synopsis}
              </p>
            )}
          </div>
        </GlassCard>
      )}

      {/* Seat Stats gauges */}
      <div className="grid grid-cols-3 gap-3 text-center py-2 bg-white/[0.02] border border-white/5 rounded-xl">
        <div className="flex flex-col">
          <span className="text-2xl font-black text-white">{availableCount}</span>
          <span className="text-[10px] uppercase font-bold text-white/40 tracking-wider">Tersedia</span>
        </div>
        <div className="flex flex-col border-x border-white/5">
          <span className="text-2xl font-black text-red-500">{seat?.booked_seats?.length || 0}</span>
          <span className="text-[10px] uppercase font-bold text-white/40 tracking-wider">Terisi</span>
        </div>
        <div className="flex flex-col">
          <span className="text-2xl font-black text-[#d91a42]">{selectedSeats.length}</span>
          <span className="text-[10px] uppercase font-bold text-white/40 tracking-wider">Dipilih</span>
        </div>
      </div>

      {/* Curved Screen Element */}
      <CinemaScreen />

      {/* Denah Kursi Grid */}
      {seat && (
        <SeatGrid
          bookedSeats={seat.booked_seats}
          selectedSeats={selectedSeats}
          onSeatToggle={handleSeatToggle}
        />
      )}

      {/* F&B Selection and Ticket Pricing Details */}
      {selectedSeats.length > 0 && (
        <div className="space-y-4 animate-fade-in">
          {/* F&B Delivery Option Card */}
          <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">🍿</span>
                <div>
                  <h4 className="text-sm font-bold text-white">Layanan Antar F&B ke Kursi secara Real-time</h4>
                  <p className="text-xs text-white/50">Antar popcorn/minuman agar tidak antri. Langsung ke kursi pada menit spesifik film berjalan.</p>
                </div>
              </div>
              <input
                type="checkbox"
                id="toggle-fnb"
                checked={includeFnb}
                onChange={(e) => setIncludeFnb(e.target.checked)}
                className="w-5 h-5 accent-[#800020] cursor-pointer"
              />
            </div>

            {includeFnb && (
              <div className="pt-4 border-t border-white/5 space-y-4 animate-fade-in">
                {/* Seat & Minute Customization */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Delivery Seat Dropdown */}
                  <div className="flex flex-col gap-1.5 col-span-1">
                    <label className="text-white/55 text-[10px] uppercase font-extrabold tracking-wider pl-1">Nomor Kursi Pengantaran</label>
                    <select
                      value={deliverySeat}
                      onChange={(e) => setDeliverySeat(Number(e.target.value))}
                      className="bg-[#181818] text-white border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#851e3e] shadow-inner"
                    >
                      {selectedSeats.map(s => (
                        <option key={s} value={s} className="bg-[#121212] text-white">Kursi {s}</option>
                      ))}
                    </select>
                  </div>

                  {/* Delivery Minute Slider */}
                  <div className="flex flex-col gap-1.5 col-span-1">
                    <div className="flex justify-between pl-1">
                      <label className="text-white/55 text-[10px] uppercase font-extrabold tracking-wider">Antar pada Menit Ke-</label>
                      <span className="text-xs text-[#d91a42] font-black">Menit {deliveryMinute} Film</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="5"
                        max="150"
                        step="5"
                        value={deliveryMinute}
                        onChange={(e) => setDeliveryMinute(Number(e.target.value))}
                        className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#800020]"
                      />
                    </div>
                  </div>
                </div>

                {/* F&B Items List Selector */}
                <div className="space-y-2">
                  <label className="text-white/55 text-[10px] uppercase font-extrabold tracking-wider pl-1">Pilih Menu Makanan & Minuman</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {Object.entries(fnbPrices).map(([item, price]) => {
                      const qty = fnbCart[item] || 0;
                      return (
                        <div key={item} className="flex justify-between items-center bg-white/[0.04] rounded-xl p-3 border border-white/5">
                          <div>
                            <h5 className="text-xs font-bold text-white">{item}</h5>
                            <span className="text-[10px] text-white/50">Rp {price.toLocaleString('id-ID')}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setFnbCart(prev => ({ ...prev, [item]: Math.max(0, qty - 1) }))}
                              className="w-7 h-7 flex items-center justify-center bg-white/5 hover:bg-white/10 rounded-lg text-white font-black text-sm select-none"
                            >
                              -
                            </button>
                            <span className="w-5 text-center text-xs font-bold">{qty}</span>
                            <button
                              type="button"
                              onClick={() => setFnbCart(prev => ({ ...prev, [item]: qty + 1 }))}
                              className="w-7 h-7 flex items-center justify-center bg-white/5 hover:bg-white/10 rounded-lg text-[#d91a42] font-black text-sm select-none"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Transaction Financial Summary */}
          <div className="bg-[#800020]/5 border border-[#800020]/20 rounded-2xl p-5 space-y-2.5">
            <h4 className="text-xs uppercase font-extrabold tracking-widest text-[#d91a42]">Rincian Transaksi</h4>
            <div className="flex justify-between items-center text-sm">
              <span className="text-white/50">Tiket Bioskop ({selectedSeats.length}x)</span>
              <span className="text-white font-semibold">Rp {((film?.ticket_price || 50000) * selectedSeats.length).toLocaleString('id-ID')}</span>
            </div>
            {includeFnb && fnbTotal > 0 && (
              <div className="flex justify-between items-center text-sm">
                <span className="text-white/50">Layanan Antar F&B ({Object.entries(fnbCart).filter(([_, q]) => q > 0).map(([k, q]) => `${q}x ${k.split(' ')[1] || k}`).join(', ')})</span>
                <span className="text-white font-semibold">+ Rp {fnbTotal.toLocaleString('id-ID')}</span>
              </div>
            )}
            <div className="border-t border-white/5 pt-2 flex justify-between items-center">
              <span className="text-sm font-bold text-white">Total Pembayaran</span>
              <span className="text-lg font-black text-red-500">
                Rp {(((film?.ticket_price || 50000) * selectedSeats.length) + fnbTotal).toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Booking Confirm buttons */}
      <div className="pt-4 max-w-[320px] mx-auto w-full">
        <button
          type="button"
          onClick={handleBooking}
          disabled={selectedSeats.length === 0 || booking}
          className="w-full bg-[#800020] hover:bg-[#a31536] disabled:opacity-40 disabled:hover:bg-[#800020] text-white font-extrabold py-3.5 px-6 rounded-xl text-center shadow-[0_8px_24px_rgba(128,0,32,0.4)] active:scale-[0.98] transition-all duration-200 outline-none flex items-center justify-center gap-2"
        >
          {booking ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            `Konfirmasi & Bayar`
          )}
        </button>
      </div>
    </div>
  );
}
