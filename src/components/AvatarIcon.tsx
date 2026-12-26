import {
  Award,
  Crown,
  Flame,
  Gamepad2,
  Globe,
  Layers,
  Layout,
  Sparkles,
  Star,
  Terminal,
  Trophy,
  Zap,
} from 'lucide-react';

export function AvatarIcon({ id, size = 44 }: { id: string; size?: number }) {
  const s = size;
  switch (id) {
    case 'bot':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" aria-hidden="true">
          <rect x="8" y="14" width="48" height="42" rx="14" fill="#FFE135" stroke="#0F0F14" strokeWidth="4" />
          <line x1="32" y1="6" x2="32" y2="14" stroke="#0F0F14" strokeWidth="4" strokeLinecap="round" />
          <circle cx="32" cy="6" r="4" fill="#FF5DB1" stroke="#0F0F14" strokeWidth="2.5" />
          <rect x="18" y="26" width="10" height="10" rx="4" fill="#0F0F14" />
          <rect x="36" y="26" width="10" height="10" rx="4" fill="#0F0F14" />
          <circle cx="22" cy="30" r="2.2" fill="#FFFFFF" />
          <circle cx="40" cy="30" r="2.2" fill="#FFFFFF" />
          <rect x="22" y="42" width="20" height="6" rx="3" fill="#FF5DB1" stroke="#0F0F14" strokeWidth="2.5" />
        </svg>
      );
    case 'frog':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="20" cy="18" r="10" fill="#FFFFFF" stroke="#0F0F14" strokeWidth="4" />
          <circle cx="44" cy="18" r="10" fill="#FFFFFF" stroke="#0F0F14" strokeWidth="4" />
          <rect x="8" y="20" width="48" height="36" rx="18" fill="#FFFFFF" stroke="#0F0F14" strokeWidth="4" />
          <circle cx="20" cy="18" r="4" fill="#0F0F14" />
          <circle cx="44" cy="18" r="4" fill="#0F0F14" />
          <circle cx="17" cy="38" r="4" fill="#FF5DB1" />
          <circle cx="47" cy="38" r="4" fill="#FF5DB1" />
          <path d="M24 41 Q32 49 40 41" fill="none" stroke="#0F0F14" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'star':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" aria-hidden="true">
          <path
            d="M32 6 L39.5 22 L57 24.5 L44.5 36.5 L47.5 54 L32 45.5 L16.5 54 L19.5 36.5 L7 24.5 L24.5 22 Z"
            fill="#FFE135"
            stroke="#0F0F14"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <circle cx="26" cy="31" r="3" fill="#0F0F14" />
          <circle cx="38" cy="31" r="3" fill="#0F0F14" />
          <path d="M27 38 Q32 42 37 38" fill="none" stroke="#FF5DB1" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'bear':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="16" cy="18" r="9" fill="#FF5DB1" stroke="#0F0F14" strokeWidth="4" />
          <circle cx="48" cy="18" r="9" fill="#FF5DB1" stroke="#0F0F14" strokeWidth="4" />
          <circle cx="32" cy="36" r="21" fill="#FF5DB1" stroke="#0F0F14" strokeWidth="4" />
          <ellipse cx="32" cy="42" rx="10" ry="8" fill="#FFFFFF" stroke="#0F0F14" strokeWidth="3" />
          <circle cx="24" cy="30" r="3.2" fill="#0F0F14" />
          <circle cx="40" cy="30" r="3.2" fill="#0F0F14" />
          <circle cx="32" cy="39" r="3" fill="#0F0F14" />
        </svg>
      );
    case 'rocket':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" aria-hidden="true">
          <path d="M32 6 C45 18 46 36 44 48 L20 48 C18 36 19 18 32 6 Z" fill="#FFFFFF" stroke="#0F0F14" strokeWidth="4" strokeLinejoin="round" />
          <path d="M20 38 L10 50 L20 48 Z" fill="#FF5DB1" stroke="#0F0F14" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M44 38 L54 50 L44 48 Z" fill="#FF5DB1" stroke="#0F0F14" strokeWidth="3.5" strokeLinejoin="round" />
          <circle cx="32" cy="28" r="7" fill="#FFE135" stroke="#0F0F14" strokeWidth="3.5" />
          <path d="M26 48 L32 59 L38 48 Z" fill="#FFE135" stroke="#0F0F14" strokeWidth="3" strokeLinejoin="round" />
        </svg>
      );
    case 'cat':
    default:
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" aria-hidden="true">
          <path d="M14 26 L18 8 L29 19 Z" fill="#FF5DB1" stroke="#0F0F14" strokeWidth="4" strokeLinejoin="round" />
          <path d="M50 26 L46 8 L35 19 Z" fill="#FF5DB1" stroke="#0F0F14" strokeWidth="4" strokeLinejoin="round" />
          <rect x="10" y="18" width="44" height="38" rx="18" fill="#FF5DB1" stroke="#0F0F14" strokeWidth="4" />
          <circle cx="24" cy="34" r="3.8" fill="#0F0F14" />
          <circle cx="40" cy="34" r="3.8" fill="#0F0F14" />
          <circle cx="25" cy="32.5" r="1.3" fill="#FFFFFF" />
          <circle cx="41" cy="32.5" r="1.3" fill="#FFFFFF" />
          <polygon points="32,39 28,43 36,43" fill="#FFE135" stroke="#0F0F14" strokeWidth="2" strokeLinejoin="round" />
          <path d="M26 46 Q32 51 38 46" fill="none" stroke="#0F0F14" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
  }
}

export function BadgeLucideIcon({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case 'Sparkles': return <Sparkles className={className} />;
    case 'Terminal': return <Terminal className={className} />;
    case 'Crown': return <Crown className={className} />;
    case 'Zap': return <Zap className={className} />;
    case 'Flame': return <Flame className={className} />;
    case 'Gamepad2': return <Gamepad2 className={className} />;
    case 'Trophy': return <Trophy className={className} />;
    case 'Layout': return <Layout className={className} />;
    case 'Layers': return <Layers className={className} />;
    case 'Globe': return <Globe className={className} />;
    case 'Star': return <Star className={className} />;
    case 'Award': return <Award className={className} />;
    default: return <Star className={className} />;
  }
}
