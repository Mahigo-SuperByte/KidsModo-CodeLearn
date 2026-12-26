import { useState } from 'react';
import { Award, Download, Printer, ShieldCheck, X } from 'lucide-react';
import {
  downloadCertificatePng,
  downloadCertificateSvg,
  type CertificateData,
} from '../utils/certificate';
import { soundEngine } from '../audio/soundEngine';

interface CertificateModalProps {
  data: CertificateData;
  onClose: () => void;
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
}

export function CertificateModal({ data, onClose }: CertificateModalProps) {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadPng = async () => {
    soundEngine.playButton();
    setDownloading(true);
    try {
      await downloadCertificatePng(data);
      soundEngine.playSuccess();
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadSvg = () => {
    soundEngine.playButton();
    downloadCertificateSvg(data);
    soundEngine.playSuccess();
  };

  const handlePrint = () => {
    soundEngine.playButton();
    window.print();
  };

  return (
    <div
      className="fixed inset-0 bg-black/88 z-[60] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Exam Certificate"
      data-testid="certificate-modal"
      onClick={() => {
        soundEngine.playDialogClose();
        onClose();
      }}
    >
      <div
        className="max-w-3xl w-full space-y-3 my-auto animate-km-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Controls */}
        <div className="flex items-center justify-between gap-2 bg-[#181822] border-2 border-white/15 rounded-2xl px-4 py-2 no-print">
          <div className="inline-flex items-center gap-2 text-[#FFE135] text-base sm:text-lg font-bold">
            <Award className="w-5 h-5" />
            <span>Your Official Certification</span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playDialogClose();
              onClose();
            }}
            className="btn-3d btn-3d-dark rounded-xl p-2"
            aria-label="Close certificate"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Diploma Card */}
        <div className="bg-white text-[#0F0F14] rounded-[28px] border-[8px] border-[#FFE135] ring-4 ring-[#0F0F14] p-4 sm:p-6 shadow-[0_14px_0_#08080C] relative overflow-hidden">
          {/* Dashed Pink inner frame */}
          <div className="border-4 border-dashed border-[#FF5DB1] rounded-[20px] p-4 sm:p-6 text-center relative space-y-3">
            {/* Corner dots */}
            <span className="hidden sm:block absolute -top-3 -left-3 w-6 h-6 rounded-full bg-[#FFE135] border-3 border-[#0F0F14]" aria-hidden="true" />
            <span className="hidden sm:block absolute -top-3 -right-3 w-6 h-6 rounded-full bg-[#FF5DB1] border-3 border-[#0F0F14]" aria-hidden="true" />
            <span className="hidden sm:block absolute -bottom-3 -left-3 w-6 h-6 rounded-full bg-[#FF5DB1] border-3 border-[#0F0F14]" aria-hidden="true" />
            <span className="hidden sm:block absolute -bottom-3 -right-3 w-6 h-6 rounded-full bg-[#FFE135] border-3 border-[#0F0F14]" aria-hidden="true" />

            {/* Brand Pill with attached KidsModo Logo */}
            <div className="inline-flex items-center justify-center gap-2 bg-[#0F0F14] rounded-full px-5 py-1.5">
              <img
                src="/assets/aistudio/KidsModo-removebg-preview__1__657b15d0.png"
                alt="KidsModo"
                className="h-6 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
              <span className="text-white text-sm sm:text-base font-bold">CodeLearn</span>
            </div>

            <div>
              <h2 className="text-2xl sm:text-4xl text-[#0F0F14] leading-tight">
                Certificate of Achievement
              </h2>
              <p className="text-xs sm:text-sm font-fredoka-body text-[#52526B] mt-0.5">
                This officially certifies that
              </p>
            </div>

            {/* Recipient Name Banner */}
            <div className="bg-[#FFE135] border-4 border-[#0F0F14] rounded-2xl py-3 px-6 max-w-lg mx-auto shadow-[0_5px_0_#C29F00]">
              <div className="text-2xl sm:text-4xl text-[#0F0F14] break-words">
                {data.childName}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-sm font-fredoka-body text-[#2A2A3B]">
                Age {data.age} · Level {data.level} ({data.levelTitle})
              </div>
              <div className="text-base sm:text-lg text-[#FF5DB1] font-bold">
                Successfully passed the KidsModo vExam!
              </div>
              <div className="text-xs sm:text-sm font-fredoka-body text-[#52526B]">
                Tracks Verified: {data.tracksLabel}
              </div>
            </div>

            {/* Stats Bar */}
            <div className="grid grid-cols-3 gap-2 bg-[#0F0F14] text-white rounded-2xl py-3 px-4 max-w-lg mx-auto">
              <div>
                <div className="text-lg sm:text-2xl text-[#FFE135] tabular-nums">
                  {data.score}/{data.total}
                </div>
                <div className="text-[10px] font-fredoka-body tracking-wide text-white/80">SCORE</div>
              </div>
              <div>
                <div className="text-lg sm:text-2xl text-white tabular-nums">
                  {formatDuration(data.secondsUsed)}
                </div>
                <div className="text-[10px] font-fredoka-body tracking-wide text-[#FFE135]">TIME</div>
              </div>
              <div>
                <div className={`text-lg sm:text-2xl tabular-nums ${data.violations === 0 ? 'text-[#FFE135]' : 'text-[#FF5DB1]'}`}>
                  {3 - Math.min(3, data.violations)}/3
                </div>
                <div className="text-[10px] font-fredoka-body tracking-wide text-white/80">HEARTS</div>
              </div>
            </div>

            {/* Footer Signature + Seal + Date */}
            <div className="grid grid-cols-3 items-center gap-3 pt-2 max-w-xl mx-auto">
              <div className="border-t-2 border-[#0F0F14] pt-1.5">
                <div className="text-xs sm:text-sm font-bold text-[#0F0F14]">KidsModo Academy</div>
                <div className="text-[10px] font-fredoka-body text-[#52526B]">Verified School</div>
              </div>

              <div className="flex justify-center">
                <div className="w-22 h-22 sm:w-24 sm:h-24 rounded-full bg-[#FF5DB1] border-4 border-[#0F0F14] flex items-center justify-center shadow-[0_4px_0_#A61E67]">
                  <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-[#FFE135] border-2 border-[#0F0F14] flex flex-col items-center justify-center leading-tight">
                    <ShieldCheck className="w-4 h-4 text-[#0F0F14] mb-0.5" />
                    <span className="text-[9px] font-bold text-[#0F0F14] tracking-tight">
                      {data.honestAward ? 'HONEST' : 'PASSED'}
                    </span>
                    <span className="text-[9px] font-bold text-[#FF5DB1] tracking-tight">CODER</span>
                  </div>
                </div>
              </div>

              <div className="border-t-2 border-[#0F0F14] pt-1.5">
                <div className="text-xs sm:text-sm font-bold text-[#0F0F14]">{data.issuedDate}</div>
                <div className="text-[10px] font-fredoka-body text-[#52526B] tabular-nums">
                  {data.certificateCode}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Download Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 no-print">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPng}
            className="btn-3d btn-3d-yellow rounded-2xl py-3 text-sm"
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? 'Creating PNG...' : 'Download PNG'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="btn-3d btn-3d-pink rounded-2xl py-3 text-sm"
          >
            <Download className="w-4 h-4" />
            <span>Download SVG</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="btn-3d btn-3d-white rounded-2xl py-3 text-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}
