import { useMemo } from 'react';
import { createAvatar } from '@dicebear/core';
import {
  adventurer,
  bigSmile,
  bottts,
  funEmoji,
  pixelArt,
} from '@dicebear/collection';
import {
  Award,
  Crown,
  Flame,
  Gamepad2,
  Globe,
  Layers,
  Layout,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Terminal,
  Trophy,
  Zap,
} from 'lucide-react';

export type DiceBearStyleId = 'bottts' | 'adventurer' | 'funEmoji' | 'pixelArt' | 'bigSmile';

export const DICEBEAR_STYLES: { id: DiceBearStyleId; label: string }[] = [
  { id: 'bottts', label: 'Bottts' },
  { id: 'adventurer', label: 'Adventurer' },
  { id: 'funEmoji', label: 'Emoji' },
  { id: 'pixelArt', label: 'Pixel' },
  { id: 'bigSmile', label: 'Smile' },
];

const FUN_SEEDS = [
  'SunnyBot',
  'PixelCat',
  'StarNinja',
  'TurboKid',
  'PinkRocket',
  'CodeHero',
  'ZapFrog',
  'GoldenBear',
  'CloudJump',
  'MegaSpark',
];

export function getRandomSeed(): string {
  const base = FUN_SEEDS[Math.floor(Math.random() * FUN_SEEDS.length)];
  const num = Math.floor(Math.random() * 99) + 1;
  return `${base}${num}`;
}

export function parseAvatarId(raw: string): { style: DiceBearStyleId; seed: string } {
  const trimmed = (raw || '').trim();
  const colonIdx = trimmed.indexOf(':');
  if (colonIdx > 0) {
    const candidateStyle = trimmed.slice(0, colonIdx) as DiceBearStyleId;
    const candidateSeed = trimmed.slice(colonIdx + 1).trim();
    if (DICEBEAR_STYLES.some((s) => s.id === candidateStyle)) {
      return {
        style: candidateStyle,
        seed: candidateSeed || 'KidsModo',
      };
    }
  }
  return {
    style: 'bottts',
    seed: trimmed || 'KidsModo',
  };
}

export function formatAvatarId(style: DiceBearStyleId, seed: string): string {
  const cleanSeed = seed.trim().slice(0, 40) || 'KidsModo';
  return `${style}:${cleanSeed}`;
}

function getDiceBearDataUri(style: DiceBearStyleId, seed: string): string {
  const common = {
    seed: seed || 'KidsModo',
    backgroundColor: ['ffe135', 'ff5db1', 'ffffff'],
    radius: 24,
  };

  switch (style) {
    case 'adventurer':
      return createAvatar(adventurer, common).toDataUri();
    case 'funEmoji':
      return createAvatar(funEmoji, common).toDataUri();
    case 'pixelArt':
      return createAvatar(pixelArt, common).toDataUri();
    case 'bigSmile':
      return createAvatar(bigSmile, common).toDataUri();
    case 'bottts':
    default:
      return createAvatar(bottts, common).toDataUri();
  }
}

export function AvatarIcon({ id, size = 44 }: { id: string; size?: number }) {
  const { style, seed } = parseAvatarId(id);

  const dataUri = useMemo(() => {
    try {
      return getDiceBearDataUri(style, seed);
    } catch {
      return '';
    }
  }, [style, seed]);

  if (!dataUri) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-xl bg-[#FFE135] border-2 border-[#0F0F14] flex items-center justify-center text-[#0F0F14] font-bold text-xs"
        aria-hidden="true"
      >
        {(seed[0] || 'K').toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={dataUri}
      width={size}
      height={size}
      alt={`Avatar ${seed}`}
      style={{ width: size, height: size }}
      className="rounded-xl border-2 border-[#0F0F14] object-cover shrink-0 bg-white"
    />
  );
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
    case 'Target': return <Target className={className} />;
    case 'ShieldCheck': return <ShieldCheck className={className} />;
    default: return <Star className={className} />;
  }
}
