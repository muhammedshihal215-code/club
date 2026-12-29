import { useEffect, useRef, useState } from 'react';
import { Shield } from 'lucide-react';
import type { Player, ShopProduct } from '../types/club';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

function isSafeImageSrc(src?: string): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function SafeImage({ src, alt, className = '', fallbackTitle }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed || !isSafeImageSrc(src)) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#16101b] via-[#0c0c12] to-[#1a0b12] text-[#c8cdd6] ${className}`}
      >
        <Shield className="w-8 h-8 opacity-40 mb-2" />
        {fallbackTitle && (
          <span className="text-xs font-medium tracking-wide opacity-70 px-3 text-center">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function DragonParticles({ density = 42, className = '' }: { density?: number; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = (canvas.width = canvas.offsetWidth || window.innerWidth);
    let height = (canvas.height = canvas.offsetHeight || window.innerHeight);

    const resize = () => {
      width = canvas.width = canvas.offsetWidth || window.innerWidth;
      height = canvas.height = canvas.offsetHeight || window.innerHeight;
    };
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: density }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2.1 + 0.6,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -(Math.random() * 0.65 + 0.2),
      alpha: Math.random() * 0.55 + 0.2,
      isPurple: i % 3 === 0,
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.isPurple
          ? `rgba(147, 83, 255, ${p.alpha})`
          : `rgba(239, 46, 72, ${p.alpha})`;
        ctx.fill();
      }
      if (!prefersReduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}

export function DragonSilhouetteSVG({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dragonFire" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ef2e48" stopOpacity="0.9" />
          <stop offset="52%" stopColor="#7c3aed" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#c8cdd6" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <path
        d="M300 44C276 66 254 88 242 122C212 88 158 58 84 48C104 92 128 124 166 150C122 146 78 154 34 182C86 196 130 202 182 212C146 226 116 250 96 286C146 266 194 252 246 256C258 292 252 332 222 372C264 360 296 336 300 302C304 336 336 360 378 372C348 332 342 292 354 256C406 252 454 266 504 286C484 250 454 226 418 212C470 202 514 196 566 182C522 154 478 146 434 150C472 124 496 92 516 48C442 58 388 88 358 122C346 88 324 66 300 44Z"
        stroke="url(#dragonFire)"
        strokeWidth="2.5"
        fill="url(#dragonFire)"
        fillOpacity="0.14"
      />
      <path
        d="M300 84L276 136L300 174L324 136L300 84ZM272 198L300 264L328 198L300 180L272 198Z"
        fill="url(#dragonFire)"
        fillOpacity="0.35"
      />
      <circle cx="286" cy="128" r="3.5" fill="#ef2e48" />
      <circle cx="314" cy="128" r="3.5" fill="#9353ff" />
    </svg>
  );
}

export function PlayerCardArt({ player }: { player: Player }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [player.imageUrl]);

  if (player.imageUrl && !imgFailed && isSafeImageSrc(player.imageUrl)) {
    return (
      <img
        src={player.imageUrl}
        alt={player.name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover object-top"
      />
    );
  }

  const accent =
    player.position === 'GK'
      ? { primary: '#9353ff', secondary: '#2f1a4d' }
      : player.position === 'DEF'
      ? { primary: '#c8cdd6', secondary: '#1c202a' }
      : player.position === 'MID'
      ? { primary: '#a855f7', secondary: '#231338' }
      : { primary: '#ef2e48', secondary: '#361018' };

  return (
    <div
      className="relative w-full h-full flex items-end justify-center overflow-hidden"
      style={{
        background: `radial-gradient(circle at 50% 25%, ${accent.secondary} 0%, #0b0b11 72%)`,
      }}
    >
      {/* Subtle diagonal texture */}
      <svg
        viewBox="0 0 260 280"
        className="w-[82%] h-[88%] translate-y-4 select-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`kit-${player.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={accent.primary} stopOpacity="0.28" />
            <stop offset="50%" stopColor="#14141e" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#09090e" stopOpacity="1" />
          </linearGradient>
        </defs>
        {/* Stylized athletic jersey silhouette */}
        <path
          d="M78 44 L106 32 Q130 50 154 32 L182 44 L228 84 L196 122 L178 104 L178 260 L82 260 L82 104 L64 122 L32 84 Z"
          fill={`url(#kit-${player.id})`}
          stroke={accent.primary}
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        {/* Vertical club stripes */}
        <rect x="108" y="42" width="12" height="218" fill="#d91e36" fillOpacity="0.22" />
        <rect x="140" y="42" width="12" height="218" fill="#7c3aed" fillOpacity="0.22" />
        {/* Shoulder trim */}
        <line x1="80" y1="45" x2="48" y2="74" stroke="#c8cdd6" strokeOpacity="0.55" strokeWidth="3" />
        <line x1="180" y1="45" x2="212" y2="74" stroke="#c8cdd6" strokeOpacity="0.55" strokeWidth="3" />
        {/* Squad number */}
        <text
          x="130"
          y="162"
          textAnchor="middle"
          fill="#f2f4f8"
          fillOpacity="0.9"
          style={{
            fontFamily: 'Oswald, sans-serif',
            fontSize: '74px',
            fontWeight: 700,
            letterSpacing: '-0.02em',
          }}
        >
          {player.number}
        </text>
        <text
          x="130"
          y="196"
          textAnchor="middle"
          fill="#c8cdd6"
          fillOpacity="0.7"
          style={{
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            fontSize: '12px',
            fontWeight: 600,
            letterSpacing: '0.18em',
          }}
        >
          {player.shortName.toUpperCase().slice(0, 12)}
        </text>
      </svg>
    </div>
  );
}

export function ShopProductVisual({ product }: { product: ShopProduct }) {
  if (product.imageUrl) {
    return (
      <SafeImage
        src={product.imageUrl}
        alt={product.name}
        fallbackTitle={product.name}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
    );
  }

  return (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#15111e] via-[#0c0c12] to-[#1a0d12] p-8">
      {product.variant === 'training' && (
        <svg viewBox="0 0 220 220" className="w-40 h-40" aria-hidden="true">
          <path
            d="M66 36 L94 26 Q110 38 126 26 L154 36 L196 72 L172 104 L154 88 L154 196 L66 196 L66 88 L48 104 L24 72 Z"
            fill="#14141d"
            stroke="#c8cdd6"
            strokeOpacity="0.35"
            strokeWidth="2"
          />
          <line x1="110" y1="34" x2="110" y2="92" stroke="#d91e36" strokeWidth="3" />
          <path d="M66 122 L154 102 L154 128 L66 148 Z" fill="#7c3aed" fillOpacity="0.38" />
          <path d="M66 148 L154 128 L154 142 L66 162 Z" fill="#d91e36" fillOpacity="0.55" />
          <text x="110" y="182" textAnchor="middle" fill="#c8cdd6" fontSize="11" fontWeight="600" letterSpacing="3">KVS</text>
        </svg>
      )}
      {product.variant === 'scarf' && (
        <svg viewBox="0 0 240 160" className="w-48 h-32" aria-hidden="true">
          <rect x="20" y="54" width="200" height="52" rx="4" fill="#13131c" stroke="#c8cdd6" strokeOpacity="0.3" />
          <rect x="20" y="54" width="44" height="52" fill="#d91e36" fillOpacity="0.72" />
          <rect x="176" y="54" width="44" height="52" fill="#7c3aed" fillOpacity="0.72" />
          <text x="120" y="86" textAnchor="middle" fill="#f2f4f8" fontSize="16" fontFamily="Oswald" fontWeight="700" letterSpacing="3">
            NEXORA FC
          </text>
          {[0, 1, 2, 3, 4].map((i) => (
            <line key={i} x1={12} y1={58 + i * 11} x2={20} y2={58 + i * 11} stroke="#c8cdd6" strokeWidth="2" />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <line key={i} x1={220} y1={58 + i * 11} x2={228} y2={58 + i * 11} stroke="#c8cdd6" strokeWidth="2" />
          ))}
        </svg>
      )}
      {product.variant === 'ball' && (
        <svg viewBox="0 0 200 200" className="w-36 h-36" aria-hidden="true">
          <circle cx="100" cy="100" r="74" fill="#111118" stroke="#c8cdd6" strokeOpacity="0.45" strokeWidth="2" />
          <polygon points="100,66 130,86 118,122 82,122 70,86" fill="#d91e36" fillOpacity="0.55" stroke="#c8cdd6" strokeOpacity="0.7" strokeWidth="1.5" />
          <path d="M100 66 L100 26 M130 86 L170 76 M118 122 L144 160 M82 122 L56 160 M70 86 L30 76" stroke="#7c3aed" strokeOpacity="0.75" strokeWidth="2" />
        </svg>
      )}
      {product.variant === 'cap' && (
        <svg viewBox="0 0 220 160" className="w-44 h-32" aria-hidden="true">
          <path d="M48 106 Q48 44 112 44 Q168 44 176 106 Z" fill="#14141d" stroke="#c8cdd6" strokeOpacity="0.4" strokeWidth="2" />
          <path d="M36 106 Q116 100 200 116 Q160 128 36 114 Z" fill="#0d0d13" stroke="#d91e36" strokeOpacity="0.65" strokeWidth="2" />
          <polygon points="110,64 122,74 118,90 102,90 98,74" fill="none" stroke="#c8cdd6" strokeWidth="2" />
          <circle cx="110" cy="77" r="3" fill="#ef2e48" />
        </svg>
      )}
    </div>
  );
}
