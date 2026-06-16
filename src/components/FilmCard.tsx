import React from 'react';
import { Film } from '../services/api';

interface FilmCardProps {
  film: Film;
  onPress: (film: Film) => void;
  key?: any;
}

export default function FilmCard({ film, onPress }: FilmCardProps) {
  const starsCount = Math.round(film.rating / 2); // Map 0-10 scale raw value to 5-star standard

  return (
    <div 
      onClick={() => onPress(film)}
      className="group bg-white/[0.04] backdrop-blur-md border border-white/10 rounded-2xl p-5 flex flex-col md:flex-row gap-5 items-center cursor-pointer hover:bg-white/[0.08] hover:border-white/20 transition-all duration-300 transform hover:translate-y-[-2px] shadow-lg"
    >
      {/* Poster Placeholder */}
      <div className="w-16 h-20 md:w-20 md:h-24 bg-[#800020] rounded-xl flex items-center justify-center font-bold text-white text-3xl shadow-md group-hover:scale-105 transition-transform duration-300">
        {film.title.charAt(0).toUpperCase()}
      </div>

      {/* Info Section */}
      <div className="flex-1 text-center md:text-left">
        <h3 className="text-xl font-bold text-white group-hover:text-red-400 transition-colors duration-300">
          {film.title}
        </h3>

        <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mt-2 mb-3">
          <span className="bg-[#800020] text-xs font-semibold px-3 py-1 rounded-full text-white tracking-wide">
            {film.genre}
          </span>
          <span className="text-white/60 text-sm font-medium">
            {film.year}
          </span>
        </div>

        {/* Dynamic Stars Row */}
        <div className="flex items-center justify-center md:justify-start gap-2">
          <div className="flex text-yellow-500 font-bold tracking-tight text-sm">
            {'★'.repeat(starsCount)}
            <span className="opacity-30">{'★'.repeat(Math.max(0, 5 - starsCount))}</span>
          </div>
          <span className="text-white/50 text-xs font-semibold px-2 py-0.5 bg-white/5 rounded">
            ⭐ {film.rating.toFixed(1)}
          </span>
        </div>
      </div>
      
      {/* Booking Prompt arrow */}
      <div className="hidden md:flex items-center justify-center w-10 h-10 rounded-full bg-white/5 text-white/40 group-hover:bg-[#800020] group-hover:text-white transition-all duration-300">
        ➔
      </div>
    </div>
  );
}
