import React from 'react';

export default function CinemaScreen() {
  return (
    <div className="flex flex-col items-center mb-8 mt-4 select-none">
      {/* Curved Screen Element */}
      <div 
        className="w-4/5 h-6 bg-[#800020] rounded-b-[40px] flex items-center justify-center shadow-[0_6px_24px_rgba(128,0,32,0.8)] border-b border-red-500/10"
        style={{
          filter: 'drop-shadow(0 0 10px rgba(128, 0, 32, 0.5))'
        }}
      >
        <span className="text-[10px] font-black tracking-[0.6em] text-white/90 pl-[0.6em]">
          L A Y A R
        </span>
      </div>
      <span className="text-[10px] text-white/30 uppercase font-semibold tracking-wider mt-2.5">
        ▲ Arah Layar Utama ▲
      </span>
    </div>
  );
}
