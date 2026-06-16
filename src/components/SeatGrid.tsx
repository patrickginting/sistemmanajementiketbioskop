import React, { useMemo, useCallback } from 'react';
import { Colors } from '../constants/theme';

interface SeatGridProps {
  bookedSeats: number[];
  selectedSeats: number[];
  onSeatToggle: (seatNumber: number) => void;
}

export default function SeatGrid({ bookedSeats, selectedSeats, onSeatToggle }: SeatGridProps) {
  // Memoize sets for O(1) checks during massive renders
  const bookedSet = useMemo(() => new Set(bookedSeats), [bookedSeats]);
  const selectedSet = useMemo(() => new Set(selectedSeats), [selectedSeats]);

  // Stable toggle callback
  const handlePress = useCallback((seatNum: number) => {
    if (!bookedSet.has(seatNum)) {
      onSeatToggle(seatNum);
    }
  }, [bookedSet, onSeatToggle]);

  // Generate 20 seats (1-20)
  const seats = useMemo(() => Array.from({ length: 20 }, (_, i) => i + 1), []);

  // Split into rows of 4 seats per row (5 rows total)
  const rows = useMemo(() => {
    const result: number[][] = [];
    for (let i = 0; i < seats.length; i += 4) {
      result.push(seats.slice(i, i + 4));
    }
    return result;
  }, [seats]);

  return (
    <div className="py-6 flex flex-col gap-4">
      {/* 4x5 Grid Layout */}
      <div className="flex flex-col gap-3 max-w-[320px] mx-auto w-full">
        {rows.map((row, rowIndex) => (
          <div key={rowIndex} className="flex justify-center gap-4">
            {row.map((seatNum) => {
              const isBooked = bookedSet.has(seatNum);
              const isSelected = selectedSet.has(seatNum);

              let bgStyle = 'bg-white/10 hover:bg-white/20 border-white/10 text-white';
              if (isBooked) {
                bgStyle = 'bg-[#4a1c26] opacity-60 border-red-950/25 text-white/30 cursor-not-allowed';
              } else if (isSelected) {
                bgStyle = 'bg-[#d91a42] border-[#d91a42] text-white shadow-[0_0_12px_#d91a42] transform scale-105';
              }

              return (
                <button
                  key={seatNum}
                  type="button"
                  disabled={isBooked}
                  onClick={() => handlePress(seatNum)}
                  className={`w-12 h-12 rounded-lg font-mono text-sm font-semibold border flex items-center justify-center transition-all duration-200 outline-none select-none ${bgStyle}`}
                >
                  {seatNum}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Legend Block */}
      <div className="flex justify-center gap-6 mt-6 flex-wrap text-sm text-white/60">
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-white/10 border border-white/10 inline-block" />
          <span>Tersedia</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-[#d91a42] inline-block shadow-[0_0_6px_#d91a42]" />
          <span>Dipilih</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-[#4a1c26] opacity-60 inline-block" />
          <span>Terisi</span>
        </div>
      </div>
    </div>
  );
}
