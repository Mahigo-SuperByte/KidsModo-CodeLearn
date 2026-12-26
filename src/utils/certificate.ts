import type { ExamResultRecord, UserProfile } from '../types';
import { getLevelInfo } from '../game/progression';
import { normalizeTrackLabel } from './idb';

export interface CertificateData {
  childName: string;
  age: number;
  level: number;
  levelTitle: string;
  score: number;
  total: number;
  secondsUsed: number;
  violations: number;
  tracksLabel: string;
  issuedDate: string;
  certificateCode: string;
  honestAward: boolean;
}

export function buildCertificateCode(examId: string): string {
  const cleaned = (examId || 'EXAM').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix = cleaned.slice(-8).padStart(8, '0');
  return `KM-${suffix.slice(0, 4)}-${suffix.slice(4, 8)}`;
}

export function buildCertificateData(user: UserProfile, exam: ExamResultRecord): CertificateData {
  const levelInfo = getLevelInfo(user.xp);
  const trackNames = (exam.tracks && exam.tracks.length > 0 ? exam.tracks : ['python', 'javascript', 'pygame'])
    .map(normalizeTrackLabel);
  const uniqueTracks = Array.from(new Set(trackNames));

  const dateObj = new Date(exam.completedAt || Date.now());
  const issuedDate = Number.isNaN(dateObj.getTime())
    ? new Date().toISOString().slice(0, 10)
    : dateObj.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  return {
    childName: (user.childName || 'Young Coder').slice(0, 40),
    age: user.age || 8,
    level: levelInfo.level,
    levelTitle: levelInfo.title,
    score: exam.score,
    total: exam.total,
    secondsUsed: exam.secondsUsed,
    violations: exam.violations,
    tracksLabel: uniqueTracks.join(' · '),
    issuedDate,
    certificateCode: buildCertificateCode(exam.id),
    honestAward: exam.passed && exam.violations === 0,
  };
}

export function escapeXml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export function buildCertificateSvg(data: CertificateData): string {
  const safeName = escapeXml(data.childName);
  const safeTitle = escapeXml(data.levelTitle);
  const safeTracks = escapeXml(data.tracksLabel);
  const safeDate = escapeXml(data.issuedDate);
  const safeCode = escapeXml(data.certificateCode);
  const sealTitle = data.honestAward ? 'HONEST CODER' : 'VERIFIED PASS';
  const duration = escapeXml(formatDuration(data.secondsUsed));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 848" width="1200" height="848">
  <rect x="0" y="0" width="1200" height="848" fill="#0F0F14"/>
  <rect x="24" y="24" width="1152" height="800" rx="36" fill="#FFFFFF" stroke="#FFE135" stroke-width="14"/>
  <rect x="48" y="48" width="1104" height="752" rx="24" fill="none" stroke="#FF5DB1" stroke-width="6" stroke-dasharray="16 10"/>

  <!-- Playful corner accents -->
  <circle cx="96" cy="96" r="22" fill="#FFE135" stroke="#0F0F14" stroke-width="5"/>
  <circle cx="1104" cy="96" r="22" fill="#FF5DB1" stroke="#0F0F14" stroke-width="5"/>
  <circle cx="96" cy="752" r="22" fill="#FF5DB1" stroke="#0F0F14" stroke-width="5"/>
  <circle cx="1104" cy="752" r="22" fill="#FFE135" stroke="#0F0F14" stroke-width="5"/>

  <!-- Brand Header Pill -->
  <rect x="410" y="88" width="380" height="60" rx="30" fill="#0F0F14"/>
  <text x="600" y="128" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="30" fill="#FFE135">Kids<tspan fill="#FF5DB1">Modo</tspan> <tspan fill="#FFFFFF">CodeLearn</tspan></text>

  <!-- Main Heading -->
  <text x="600" y="226" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="56" fill="#0F0F14">Certificate of Achievement</text>
  <text x="600" y="268" text-anchor="middle" font-family="Fredoka, Arial, sans-serif" font-size="22" fill="#52526B">This officially certifies that</text>

  <!-- Child Name Banner -->
  <rect x="190" y="294" width="820" height="106" rx="26" fill="#FFE135" stroke="#0F0F14" stroke-width="6"/>
  <text x="600" y="366" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="54" fill="#0F0F14">${safeName}</text>

  <!-- Achievement Copy -->
  <text x="600" y="448" text-anchor="middle" font-family="Fredoka, Arial, sans-serif" font-size="22" fill="#2A2A3B">Age ${data.age} · Level ${data.level} (${safeTitle})</text>
  <text x="600" y="486" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="26" fill="#FF5DB1">Successfully passed the KidsModo vExam!</text>
  <text x="600" y="524" text-anchor="middle" font-family="Fredoka, Arial, sans-serif" font-size="20" fill="#52526B">Tracks Verified: ${safeTracks}</text>

  <!-- Stats Strip -->
  <rect x="190" y="556" width="820" height="92" rx="20" fill="#0F0F14"/>
  <text x="330" y="596" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="30" fill="#FFE135">${data.score}/${data.total}</text>
  <text x="330" y="626" text-anchor="middle" font-family="Fredoka, Arial, sans-serif" font-size="14" fill="#FFFFFF">SCORE</text>

  <text x="600" y="596" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="30" fill="#FFFFFF">${duration}</text>
  <text x="600" y="626" text-anchor="middle" font-family="Fredoka, Arial, sans-serif" font-size="14" fill="#FFE135">TIME USED</text>

  <text x="870" y="596" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="30" fill="${data.violations === 0 ? '#FFE135' : '#FF5DB1'}">${3 - Math.min(3, data.violations)}/3</text>
  <text x="870" y="626" text-anchor="middle" font-family="Fredoka, Arial, sans-serif" font-size="14" fill="#FFFFFF">INTEGRITY HEARTS</text>

  <!-- Signature & Date -->
  <line x1="150" y1="718" x2="430" y2="718" stroke="#0F0F14" stroke-width="4"/>
  <text x="290" y="706" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="20" fill="#0F0F14">KidsModo Academy</text>
  <text x="290" y="746" text-anchor="middle" font-family="Fredoka, Arial, sans-serif" font-size="15" fill="#52526B">Verified Coding School</text>

  <!-- Rosette Seal -->
  <circle cx="600" cy="712" r="54" fill="#FF5DB1" stroke="#0F0F14" stroke-width="6"/>
  <circle cx="600" cy="712" r="41" fill="#FFE135" stroke="#0F0F14" stroke-width="4"/>
  <text x="600" y="708" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="12" fill="#0F0F14">${sealTitle}</text>
  <text x="600" y="726" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="13" fill="#FF5DB1">★ vEXAM ★</text>

  <line x1="770" y1="718" x2="1050" y2="718" stroke="#0F0F14" stroke-width="4"/>
  <text x="910" y="706" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="19" fill="#0F0F14">${safeDate}</text>
  <text x="910" y="746" text-anchor="middle" font-family="Fredoka, Arial, sans-serif" font-size="14" fill="#52526B">ID: ${safeCode}</text>
</svg>`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCertificateSvg(data: CertificateData): void {
  const svg = buildCertificateSvg(data);
  const slug = data.childName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'coder';
  triggerDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `kidsmodo-certificate-${slug}.svg`);
}

export async function downloadCertificatePng(data: CertificateData): Promise<void> {
  const width = 1600;
  const height = 1131;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    downloadCertificateSvg(data);
    return;
  }

  // Render crisp SVG onto high-DPI canvas for clean PNG download
  const svgStr = buildCertificateSvg(data);
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not rasterize certificate SVG'));
      el.src = svgUrl;
    });
    ctx.drawImage(img, 0, 0, width, height);

    // Overlay real attached KidsModo logo at top pill if available
    try {
      const logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const l = new Image();
        l.crossOrigin = 'anonymous';
        l.onload = () => resolve(l);
        l.onerror = () => reject(new Error('logo unavailable'));
        l.src = '/assets/aistudio/KidsModo-removebg-preview__1__657b15d0.png';
      });
      const scale = width / 1200;
      const lh = 46 * scale;
      const lw = (logoImg.width / Math.max(1, logoImg.height)) * lh;
      ctx.fillStyle = '#0F0F14';
      const pillW = Math.max(lw + 80, 380 * scale);
      const pillH = 66 * scale;
      const px = (width - pillW) / 2;
      const py = 84 * scale;
      ctx.beginPath();
      ctx.roundRect(px, py, pillW, pillH, 33 * scale);
      ctx.fill();
      ctx.drawImage(logoImg, (width - lw) / 2, py + (pillH - lh) / 2, lw, lh);
    } catch {
      // Keep SVG-rendered brand pill text if logo cannot be drawn
    }

    await new Promise<void>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('PNG export failed'));
          return;
        }
        const slug = data.childName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'coder';
        triggerDownload(blob, `kidsmodo-certificate-${slug}.png`);
        resolve();
      }, 'image/png');
    });
  } catch {
    downloadCertificateSvg(data);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
