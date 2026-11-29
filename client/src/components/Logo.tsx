import React from 'react';
import { Link } from 'react-router-dom';

interface LogoProps {
  variant?: 'light' | 'dark'; // 'light' is for light backgrounds, 'dark' is for dark navy backgrounds
  symbolOnly?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Logo: React.FC<LogoProps> = ({
  variant = 'dark',
  symbolOnly = false,
  className = '',
  size = 'md'
}) => {
  const sizeClasses = {
    sm: 'h-8',
    md: 'h-10',
    lg: 'h-12'
  };

  const isLight = variant === 'light';

  return (
    <Link to="/" className={`inline-flex items-center gap-3 group focus:outline-none ${className}`}>
      {/* Precision Geometric H SQUARE Emblem */}
      <div className={`relative flex items-center justify-center shrink-0 ${
        size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-12 h-12 rounded-xl' : 'w-10 h-10 rounded-xl'
      } bg-[#101B33] border border-[#C6A15B]/30 shadow-subtle group-hover:border-[#C6A15B] transition-colors`}>
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full p-1.5"
        >
          <defs>
            <linearGradient id="logoGoldG" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E5C378" />
              <stop offset="50%" stopColor="#C6A15B" />
              <stop offset="100%" stopColor="#9E7D3B" />
            </linearGradient>
          </defs>
          {/* Left Pillar */}
          <rect x="12" y="11" width="5.5" height="26" rx="2.5" fill="#FFFFFF" />
          {/* Right Pillar */}
          <rect x="30.5" y="11" width="5.5" height="26" rx="2.5" fill="#FFFFFF" />
          {/* Horizontal Crossbar */}
          <rect x="15.5" y="21.5" width="17" height="5" rx="2" fill="url(#logoGoldG)" />
          {/* Tech Square Superscript (Square / H²) */}
          <rect x="29" y="8" width="7.5" height="7.5" rx="2" fill="url(#logoGoldG)" />
          {/* Core Dot */}
          <circle cx="24" cy="24" r="1.5" fill="#FFFFFF" />
        </svg>
      </div>

      {!symbolOnly && (
        <div className="flex flex-col text-left">
          <div className="flex items-center tracking-tight leading-none">
            <span className={`font-extrabold ${size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl'} ${
              isLight ? 'text-[#101B33]' : 'text-white'
            } tracking-wider`}>
              H
            </span>
            <span className={`ml-1.5 font-bold ${size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl'} text-[#C6A15B] tracking-wider`}>
              SQUARE
            </span>
          </div>
          <span className={`text-[9px] font-semibold tracking-[0.22em] uppercase mt-0.5 ${
            isLight ? 'text-slate-500' : 'text-slate-400'
          }`}>
            Build. Grow. Automate.
          </span>
        </div>
      )}
    </Link>
  );
};
