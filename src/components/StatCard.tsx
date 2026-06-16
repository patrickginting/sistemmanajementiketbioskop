import React from 'react';
import GlassCard from './GlassCard';

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  accentColor?: string; // Hex color code
  progress?: number;     // Number between 0.0 and 1.0 (optional)
  icon?: string;        // Emoji or character
}

export default function StatCard({ label, value, subtitle, accentColor = '#800020', progress, icon }: StatCardProps) {
  return (
    <GlassCard padding="p-5" className="flex-1 min-w-[200px] flex flex-col justify-between hover:scale-[1.02] transform transition-transform duration-300">
      <div>
        <div className="flex justify-between items-start mb-2">
          <span className="text-white/50 text-xs font-semibold uppercase tracking-wider">{label}</span>
          {icon && <span className="text-xl" style={{ filter: 'drop-shadow(0 0 4px rgba(255,255,255,0.1))' }}>{icon}</span>}
        </div>
        <div className="text-3xl font-extrabold tracking-tight" style={{ color: accentColor }}>
          {value}
        </div>
      </div>
      
      {(subtitle || progress !== undefined) && (
        <div className="mt-4">
          {progress !== undefined && (
            <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden mb-2">
              <div 
                className="h-full rounded-full transition-all duration-1000 ease-out"
                style={{ 
                  width: `${Math.min(progress * 100, 100)}%`,
                  backgroundColor: accentColor,
                  boxShadow: `0 0 8px ${accentColor}`
                }}
              />
            </div>
          )}
          {subtitle && <p className="text-white/40 text-xs">{subtitle}</p>}
        </div>
      )}
    </GlassCard>
  );
}
