import React from 'react';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  padding?: string;
  glow?: boolean;
  className?: string;
  key?: any;
}

export default function GlassCard({ children, padding = 'p-6', glow = false, className = '', ...props }: GlassCardProps) {
  return (
    <div
      className={`bg-white/[0.04] backdrop-blur-md border border-white/10 rounded-2xl transition-all duration-300 ${padding} ${
        glow ? 'shadow-[0_8px_32px_rgba(128,0,32,0.15)] border-red-900/30' : 'shadow-xl'
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
