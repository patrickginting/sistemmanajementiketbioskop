import React from 'react';
import { AppProvider, useAppContext } from './context/AppContext';
import DashboardView from './components/DashboardView';
import FilmsView from './components/FilmsView';
import AdminView from './components/AdminView';
import SeatBookingView from './components/SeatBookingView';
import { motion, AnimatePresence } from 'motion/react';

function AppContent() {
  const { activeTab, setActiveTab, selectedFilmId, notification, clearNotification } = useAppContext();

  // Render navigation tab icon helper
  const getTabEmoji = (tab: string) => {
    switch (tab) {
      case 'dashboard': return '📊';
      case 'films': return '🎬';
      case 'admin': return '⚙️';
      default: return '🍿';
    }
  };

  const getTabLabel = (tab: string) => {
    switch (tab) {
      case 'dashboard': return 'Dashboard';
      case 'films': return 'Daftar Film';
      case 'admin': return 'Kelola';
      default: return 'Menu';
    }
  };

  // Determine current active viewport view
  const renderView = () => {
    if (selectedFilmId) {
      return <SeatBookingView key="seat-booking" />;
    }

    switch (activeTab) {
      case 'dashboard':
        return <DashboardView key="dashboard" />;
      case 'films':
        return <FilmsView key="films" />;
      case 'admin':
        return <AdminView key="admin" />;
      default:
        return <DashboardView key="default" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#121212] text-white font-sans flex flex-col selection:bg-red-800/40 relative">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(128,0,32,0.06),transparent_45%)] pointer-events-none" />

      {/* Main Glass Header */}
      <header className="sticky top-0 z-40 bg-[#121212]/80 backdrop-blur-md border-b border-white/5 shadow-md">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
            <span className="text-2xl filter drop-shadow-[0_0_8px_#800020]">🍿</span>
            <span className="font-extrabold text-xl tracking-wider text-white">
              CINE<span className="text-[#d91a42] filter drop-shadow-[0_0_8px_rgba(217,26,66,0.3)]">AI</span>
            </span>
          </div>
          <div className="text-[10px] bg-white/5 border border-white/10 rounded px-2.0 py-1 font-mono text-white/50 tracking-wider">
            V1.0.0 · BALI
          </div>
        </div>
      </header>

      {/* Scrolling Content Stage */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-8 pb-32">
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedFilmId ? `booking-${selectedFilmId}` : activeTab}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Sticky responsive Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 p-4 bg-gradient-to-t from-black/80 to-transparent pointer-events-none">
        <div className="max-w-md mx-auto bg-[#1a1a1a]/90 backdrop-blur-xl border border-white/10 rounded-2xl p-2.5 flex justify-around shadow-[0_8px_32px_rgba(0,0,0,0.5)] pointer-events-auto">
          {(['dashboard', 'films', 'admin'] as const).map((tab) => {
            const isSelected = activeTab === tab && !selectedFilmId;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`flex-1 flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-all duration-300 outline-none select-none relative ${
                  isSelected ? 'text-[#d91a42] font-bold' : 'text-white/40 hover:text-white/75 font-semibold'
                }`}
              >
                {isSelected && (
                  <motion.div
                    layoutId="tabBackground"
                    className="absolute inset-0 bg-white/[0.04] rounded-xl border border-white/5"
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                  />
                )}
                <span className="text-xl relative z-10">{getTabEmoji(tab)}</span>
                <span className="text-[11px] relative z-10 tracking-wide">{getTabLabel(tab)}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Multi-notification dynamic Feedback Banner */}
      <AnimatePresence>
        {notification && (
          <div className="fixed top-20 left-4 right-4 z-50 flex justify-center pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: -50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className={`pointer-events-auto flex items-center gap-3 px-5 py-3.5 rounded-xl border backdrop-blur-lg shadow-2xl max-w-sm w-full ${
                notification.type === 'success'
                  ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400'
                  : notification.type === 'error'
                  ? 'bg-red-950/20 border-red-500/30 text-red-400'
                  : 'bg-zinc-900/40 border-zinc-500/30 text-zinc-300'
              }`}
            >
              <span className="text-base select-none">
                {notification.type === 'success' ? '✅' : notification.type === 'error' ? '❌' : 'ℹ️'}
              </span>
              <p className="flex-1 text-sm font-semibold tracking-wide">{notification.message}</p>
              <button
                type="button"
                onClick={clearNotification}
                className="text-white/20 hover:text-white/50 text-xs font-black p-1 transition-colors outline-none"
              >
                ✕
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
