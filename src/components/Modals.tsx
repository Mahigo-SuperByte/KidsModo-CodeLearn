import { Drum, Globe, Guitar, Music, Volume2, X } from 'lucide-react';
import type { AudioMixerState, LanguageCode, MusicPatternId } from '../types';
import { LANGUAGES, type TranslationDict } from '../i18n/translations';
import { MUSIC_PATTERNS, soundEngine } from '../audio/soundEngine';

interface LanguageModalProps {
  current: LanguageCode;
  t: TranslationDict;
  onSelect: (code: LanguageCode) => void;
  onClose: () => void;
}

export function LanguageModal({ current, t, onSelect, onClose }: LanguageModalProps) {
  return (
    <div
      className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.language}
      onClick={() => {
        soundEngine.playDialogClose();
        onClose();
      }}
    >
      <div
        className="bg-[#181822] border-4 border-[#FFE135] rounded-[28px] p-6 max-w-lg w-full shadow-[0_12px_0_#08080C] animate-km-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Globe className="w-6 h-6 text-[#FF5DB1]" />
            <h2 className="text-2xl text-white">{t.language}</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playDialogClose();
              onClose();
            }}
            className="btn-3d btn-3d-dark rounded-xl p-2"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {LANGUAGES.map((lang) => {
            const active = lang.code === current;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  onSelect(lang.code);
                  onClose();
                }}
                className={`btn-3d rounded-2xl p-3 text-left flex-col items-start gap-0.5 ${
                  active ? 'btn-3d-yellow' : 'btn-3d-dark'
                }`}
              >
                <span className="text-base leading-tight">{lang.nativeName}</span>
                <span className={`text-[11px] font-fredoka-body ${active ? 'text-[#0F0F14]/75' : 'text-white/65'}`}>
                  {lang.englishName}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface SoundMixerModalProps {
  mixer: AudioMixerState;
  t: TranslationDict;
  onChange: (next: Partial<AudioMixerState>) => void;
  onClose: () => void;
}

export function SoundMixerModal({ mixer, t, onChange, onClose }: SoundMixerModalProps) {
  return (
    <div
      className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.soundMixer}
      onClick={() => {
        soundEngine.playDialogClose();
        onClose();
      }}
    >
      <div
        className="bg-[#181822] border-4 border-[#FF5DB1] rounded-[28px] p-6 max-w-md w-full shadow-[0_12px_0_#08080C] animate-km-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Music className="w-6 h-6 text-[#FFE135]" />
            <h2 className="text-2xl text-white">{t.soundMixer}</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playDialogClose();
              onClose();
            }}
            className="btn-3d btn-3d-dark rounded-xl p-2"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Master OST Toggle + SFX Toggle */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playButton();
                onChange({ musicOn: !mixer.musicOn });
              }}
              className={`btn-3d rounded-2xl py-3 text-sm ${mixer.musicOn ? 'btn-3d-yellow' : 'btn-3d-dark'}`}
            >
              <Music className="w-4 h-4" />
              <span>OST {mixer.musicOn ? 'ON' : 'OFF'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onChange({ sfxOn: !mixer.sfxOn });
                if (!mixer.sfxOn) soundEngine.playButton();
              }}
              className={`btn-3d rounded-2xl py-3 text-sm ${mixer.sfxOn ? 'btn-3d-pink' : 'btn-3d-dark'}`}
            >
              <Volume2 className="w-4 h-4" />
              <span>SFX {mixer.sfxOn ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          {/* Individual OST Stems: Drums, Bass, Guitar */}
          <div className="bg-[#0F0F14] rounded-2xl p-4 space-y-2.5 border-2 border-white/10">
            <div className="text-xs text-white/65 font-fredoka-body">OST Tracks</div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playButton();
                  onChange({ drums: !mixer.drums });
                }}
                className={`btn-3d rounded-xl py-2.5 px-2 text-xs flex-col gap-1 ${
                  mixer.drums ? 'btn-3d-yellow' : 'btn-3d-dark'
                }`}
              >
                <Drum className="w-5 h-5" />
                <span>{t.drums}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playButton();
                  onChange({ bass: !mixer.bass });
                }}
                className={`btn-3d rounded-xl py-2.5 px-2 text-xs flex-col gap-1 ${
                  mixer.bass ? 'btn-3d-pink' : 'btn-3d-dark'
                }`}
              >
                <Volume2 className="w-5 h-5" />
                <span>{t.bass}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playButton();
                  onChange({ guitar: !mixer.guitar });
                }}
                className={`btn-3d rounded-xl py-2.5 px-2 text-xs flex-col gap-1 ${
                  mixer.guitar ? 'btn-3d-white' : 'btn-3d-dark'
                }`}
              >
                <Guitar className="w-5 h-5" />
                <span>{t.guitar}</span>
              </button>
            </div>
          </div>

          {/* OST Music Pattern Selector */}
          <div className="bg-[#0F0F14] rounded-2xl p-4 space-y-2.5 border-2 border-white/10">
            <div className="text-xs text-white/65 font-fredoka-body">Music Pattern</div>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(MUSIC_PATTERNS) as MusicPatternId[]).map((pid) => {
                const active = mixer.pattern === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => {
                      soundEngine.playButton();
                      onChange({ pattern: pid });
                    }}
                    className={`btn-3d rounded-xl py-2.5 px-2 text-xs leading-tight ${
                      active ? 'btn-3d-yellow' : 'btn-3d-dark'
                    }`}
                  >
                    <span>{MUSIC_PATTERNS[pid].label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Master Volume */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-white/80">Volume</span>
              <span className="text-[#FFE135] tabular-nums">{Math.round(mixer.volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={mixer.volume}
              onChange={(e) => onChange({ volume: Number(e.target.value) })}
              className="w-full accent-[#FF5DB1]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
