import { useState, type FormEvent } from 'react';
import { Award, Clock, Download, FileJson, Lock, LogOut, Printer, ShieldCheck, Unlock } from 'lucide-react';
import type { ExamResultRecord, UserProfile } from '../types';
import { PUZZLES, TRACKS } from '../game/puzzles';
import { buildProgressCsv, calculateAgeFromBirthDate, countCompletedInTrack, getLevelInfo } from '../game/progression';
import type { TranslationDict } from '../i18n/translations';
import { fetchServerReport, updateParentSettingsOnServer, verifyParentPinOnServer } from '../utils/api';
import { CertificateModal } from './CertificateModal';
import { buildCertificateData } from '../utils/certificate';
import { soundEngine } from '../audio/soundEngine';

interface ParentalControlsProps {
  user: UserProfile;
  t: TranslationDict;
  onUserUpdated: (user: UserProfile) => void;
  onSignOut: () => void;
}

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function ParentalControls({ user, t, onUserUpdated, onSignOut }: ParentalControlsProps) {
  const [pinInput, setPinInput] = useState('');
  const [verifiedPin, setVerifiedPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [dailyLimit, setDailyLimit] = useState(user.dailyLimitMinutes || 45);
  const [childName, setChildName] = useState(user.childName);
  const [birthDate, setBirthDate] = useState(user.birthDate || '');
  const [age, setAge] = useState(user.age);
  const [lockAudio, setLockAudio] = useState(user.lockAudio);
  const [busy, setBusy] = useState(false);
  const [selectedCertExam, setSelectedCertExam] = useState<ExamResultRecord | null>(null);

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    soundEngine.playButton();

    if (!/^\d{4}$/.test(pinInput.trim())) {
      soundEngine.playOops();
      setError('Please enter a 4-digit PIN.');
      return;
    }

    if (user.isDemo) {
      // In local demo mode, accept any 4-digit PIN chosen by the parent
      setVerifiedPin(pinInput.trim());
      soundEngine.playSuccess();
      return;
    }

    setBusy(true);
    try {
      const ok = await verifyParentPinOnServer(pinInput.trim());
      if (ok) {
        soundEngine.playSuccess();
        setVerifiedPin(pinInput.trim());
      } else {
        soundEngine.playOops();
        setError('Incorrect Parent PIN.');
      }
    } catch (err) {
      soundEngine.playOops();
      setError(err instanceof Error ? err.message : 'Incorrect Parent PIN.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!verifiedPin) return;
    setError(null);
    setStatusMsg(null);
    soundEngine.playButton();

    let resolvedAge = age;
    const trimmedDob = birthDate.trim();
    if (trimmedDob) {
      const check = calculateAgeFromBirthDate(trimmedDob);
      if (!check.valid || check.age === undefined) {
        soundEngine.playOops();
        setError(check.error || 'Please enter a valid birth date (ages 5–14) or clear it.');
        return;
      }
      resolvedAge = check.age;
      setAge(resolvedAge);
    }

    if (user.isDemo) {
      onUserUpdated({
        ...user,
        dailyLimitMinutes: dailyLimit,
        lockAudio,
        childName: childName.trim() || user.childName,
        age: resolvedAge,
        birthDate: trimmedDob || undefined,
      });
      setStatusMsg('Settings updated!');
      return;
    }

    setBusy(true);
    try {
      const updated = await updateParentSettingsOnServer({
        pin: verifiedPin,
        dailyLimitMinutes: dailyLimit,
        lockAudio,
        childName: childName.trim() || user.childName,
        age: resolvedAge,
        birthDate: trimmedDob || null,
      });
      onUserUpdated(updated);
      soundEngine.playSuccess();
      setStatusMsg('Saved to server!');
    } catch (err) {
      soundEngine.playOops();
      setError(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = async () => {
    soundEngine.playButton();
    try {
      const csv = !user.isDemo && verifiedPin
        ? await fetchServerReport(verifiedPin, 'csv')
        : buildProgressCsv(user);
      downloadBlob(csv, `kidsmodo-report-${user.childName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'child'}.csv`, 'text/csv;charset=utf-8;');
      setStatusMsg('CSV report downloaded!');
    } catch {
      downloadBlob(buildProgressCsv(user), 'kidsmodo-report.csv', 'text/csv;charset=utf-8;');
      setStatusMsg('CSV report downloaded!');
    }
  };

  const handleExportJson = async () => {
    soundEngine.playButton();
    const levelInfo = getLevelInfo(user.xp);
    const fallback = JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        childName: user.childName,
        age: user.age,
        level: levelInfo.level,
        xp: user.xp,
        streakDays: user.streakDays || 0,
        practiceSolved: user.practiceSolved || 0,
        examResults: user.examResults || [],
        totalPlaySeconds: user.totalPlaySeconds,
        dailyLimitMinutes: user.dailyLimitMinutes,
        unlockedBadges: user.unlockedBadges,
        completedPuzzles: Object.values(user.completedPuzzles),
      },
      null,
      2
    );

    try {
      const jsonStr = !user.isDemo && verifiedPin
        ? await fetchServerReport(verifiedPin, 'json')
        : fallback;
      downloadBlob(jsonStr, `kidsmodo-report-${user.childName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'child'}.json`, 'application/json');
      setStatusMsg('JSON report downloaded!');
    } catch {
      downloadBlob(fallback, 'kidsmodo-report.json', 'application/json');
      setStatusMsg('JSON report downloaded!');
    }
  };

  const handlePrint = () => {
    soundEngine.playButton();
    window.print();
  };

  if (!verifiedPin) {
    return (
      <div className="max-w-md mx-auto py-8 animate-km-pop">
        <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-[28px] p-7 text-center shadow-[0_10px_0_#09090D]">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FF5DB1] text-white border-4 border-[#0F0F14] flex items-center justify-center mb-4">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-2xl text-white">{t.parentalTitle}</h1>
          <p className="text-sm text-white/75 font-fredoka-body mt-1.5">
            {user.isDemo
              ? 'Demo mode: enter any 4 digits to preview Parental Controls & Report Export.'
              : t.enterPin}
          </p>

          <form onSubmit={handleUnlock} className="mt-5 space-y-4">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="••••"
              aria-label={t.enterPin}
              className="w-full text-center text-3xl tracking-[0.5em] rounded-2xl bg-[#0F0F14] border-3 border-white/20 focus:border-[#FFE135] outline-none py-3 text-[#FFE135]"
            />
            {error && (
              <div role="alert" className="text-sm text-[#FF5DB1] font-fredoka-body">
                {error}
              </div>
            )}
            <button type="submit" disabled={busy} className="btn-3d btn-3d-yellow w-full rounded-2xl py-3.5 text-lg">
              <Unlock className="w-5 h-5" />
              <span>{t.unlock}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  const levelInfo = getLevelInfo(user.xp);
  const completedList = Object.values(user.completedPuzzles);
  const totalAttempts = Object.values(user.attemptsByPuzzle).reduce((a, b) => a + b, 0);
  const playMinutes = Math.max(1, Math.round((user.totalPlaySeconds || 0) / 60));

  return (
    <div className="space-y-6 animate-km-slide">
      {/* Header + Export Buttons */}
      <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-[28px] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_8px_0_#09090D]">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FFE135] text-[#0F0F14] border-3 border-[#0F0F14] flex items-center justify-center">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl text-white">{t.parentalTitle}</h1>
            <p className="text-xs sm:text-sm text-white/75 font-fredoka-body">
              Monitoring {user.childName} ({user.age} {t.yearsOld}) · {levelInfo.title}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button type="button" onClick={handleExportCsv} className="btn-3d btn-3d-yellow rounded-xl px-4 py-2.5 text-xs sm:text-sm">
            <Download className="w-4 h-4" />
            <span>{t.exportCsv}</span>
          </button>
          <button type="button" onClick={handleExportJson} className="btn-3d btn-3d-pink rounded-xl px-4 py-2.5 text-xs sm:text-sm">
            <FileJson className="w-4 h-4" />
            <span>{t.exportJson}</span>
          </button>
          <button type="button" onClick={handlePrint} className="btn-3d btn-3d-white rounded-xl px-4 py-2.5 text-xs sm:text-sm">
            <Printer className="w-4 h-4" />
            <span>{t.printReport}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playButton();
              onSignOut();
            }}
            className="btn-3d btn-3d-dark rounded-xl px-4 py-2.5 text-xs sm:text-sm"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.signOut}</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="bg-[#FFE135] text-[#0F0F14] border-3 border-[#0F0F14] rounded-2xl px-4 py-2.5 text-sm font-bold">
          {statusMsg}
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-3xl p-4">
          <div className="text-xs text-white/65 font-fredoka-body">{t.level}</div>
          <div className="text-3xl text-[#FFE135] tabular-nums mt-1">{levelInfo.level}</div>
          <div className="text-xs text-white/75 tabular-nums">{user.xp} XP total</div>
        </div>
        <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-3xl p-4">
          <div className="text-xs text-white/65 font-fredoka-body">{t.completed}</div>
          <div className="text-3xl text-[#FF5DB1] tabular-nums mt-1">{completedList.length}/{PUZZLES.length}</div>
          <div className="text-xs text-white/75 tabular-nums">{user.unlockedBadges.length} badges</div>
        </div>
        <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-3xl p-4">
          <div className="text-xs text-white/65 font-fredoka-body">Time Played</div>
          <div className="text-3xl text-white tabular-nums mt-1">{playMinutes}m</div>
          <div className="text-xs text-white/75 tabular-nums">Limit: {dailyLimit}m/day</div>
        </div>
        <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-3xl p-4">
          <div className="text-xs text-white/65 font-fredoka-body">Streak &amp; Practice</div>
          <div className="text-3xl text-[#FFE135] tabular-nums mt-1">{user.streakDays || 0}d</div>
          <div className="text-xs text-white/75 tabular-nums">{user.practiceSolved || 0} drills · {totalAttempts} runs</div>
        </div>
      </div>

      {/* Track Progress + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Track Breakdown */}
        <div className="lg:col-span-7 bg-[#181822] border-4 border-[#0F0F14] rounded-[28px] p-5 space-y-4">
          <h2 className="text-xl text-white">Progress by Track</h2>
          {TRACKS.map((track) => {
            const solved = countCompletedInTrack(user.completedPuzzles, track.id);
            const total = PUZZLES.filter((p) => p.track === track.id).length;
            const pct = Math.round((solved / total) * 100);
            return (
              <div key={track.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-white">{track.name}</span>
                  <span className="text-[#FFE135] tabular-nums">{solved}/{total} ({pct}%)</span>
                </div>
                <div className="h-4 w-full rounded-full bg-[#0F0F14] overflow-hidden border-2 border-white/10">
                  <div
                    className={`h-full transition-all duration-500 ${
                      track.accent === 'yellow' ? 'bg-[#FFE135]' : 'bg-[#FF5DB1]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Parent Settings */}
        <div className="lg:col-span-5 bg-[#181822] border-4 border-[#0F0F14] rounded-[28px] p-5 space-y-4 no-print">
          <h2 className="text-xl text-white">Account Settings</h2>

          <div>
            <label className="block text-xs text-[#FFE135] mb-1">{t.childName}</label>
            <input
              type="text"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              className="w-full rounded-xl bg-[#0F0F14] border-2 border-white/20 px-3 py-2 text-white font-fredoka-body"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="km-parent-birthdate" className="block text-xs text-[#FFE135] mb-1">
                Birth Date
              </label>
              <input
                id="km-parent-birthdate"
                type="date"
                value={birthDate}
                onChange={(e) => {
                  setError(null);
                  const nextVal = e.target.value;
                  setBirthDate(nextVal);
                  if (nextVal.trim()) {
                    const check = calculateAgeFromBirthDate(nextVal);
                    if (check.valid && check.age !== undefined) {
                      setAge(check.age);
                    }
                  }
                }}
                className="w-full rounded-xl bg-[#0F0F14] border-2 border-white/20 focus:border-[#FF5DB1] outline-none px-3 py-2 text-white font-fredoka-body text-sm [color-scheme:dark]"
              />
            </div>
            <div>
              <label htmlFor="km-parent-age" className="block text-xs text-[#FFE135] mb-1">
                {t.age}
              </label>
              <input
                id="km-parent-age"
                type="number"
                min={5}
                max={14}
                value={age}
                onChange={(e) => {
                  setError(null);
                  setBirthDate('');
                  setAge(Math.min(14, Math.max(5, Number(e.target.value) || 8)));
                }}
                className="w-full rounded-xl bg-[#0F0F14] border-2 border-white/20 focus:border-[#FFE135] outline-none px-3 py-2 text-white font-fredoka-body"
              />
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setLockAudio((v) => !v)}
              className={`btn-3d w-full rounded-xl py-2 text-xs ${lockAudio ? 'btn-3d-pink' : 'btn-3d-dark'}`}
            >
              {lockAudio ? 'Audio Locked' : 'Audio Open'}
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="inline-flex items-center gap-1 text-[#FF5DB1]">
                <Clock className="w-3.5 h-3.5" />
                {t.dailyLimit}
              </span>
              <span className="tabular-nums text-white">{dailyLimit} min</span>
            </div>
            <input
              type="range"
              min={15}
              max={120}
              step={5}
              value={dailyLimit}
              onChange={(e) => setDailyLimit(Number(e.target.value))}
              className="w-full accent-[#FFE135]"
            />
          </div>

          {error && <div className="text-xs text-[#FF5DB1]">{error}</div>}

          <button
            type="button"
            disabled={busy}
            onClick={handleSaveSettings}
            className="btn-3d btn-3d-yellow w-full rounded-2xl py-3 text-sm"
          >
            {busy ? 'Saving...' : 'Save Parent Settings'}
          </button>
        </div>
      </div>

      {/* vExam History */}
      <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-[28px] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl text-white">vExam Integrity History</h2>
          <span className="text-xs text-[#FFE135] font-fredoka-body tabular-nums">
            {(user.examResults || []).length} taken
          </span>
        </div>
        {(user.examResults || []).length === 0 ? (
          <p className="text-sm text-white/65 font-fredoka-body">
            No vExams completed yet. Results and integrity alerts appear here once your child takes an exam.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="text-white/60 border-b border-white/10">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Score</th>
                  <th className="py-2 pr-3">Result</th>
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Alerts</th>
                  <th className="py-2">Certificate</th>
                </tr>
              </thead>
              <tbody>
                {(user.examResults || []).map((ex) => (
                  <tr key={ex.id} className="border-b border-white/5 text-white/90 font-fredoka-body">
                    <td className="py-2.5 pr-3 whitespace-nowrap">{ex.completedAt.slice(0, 10)}</td>
                    <td className="py-2.5 pr-3 tabular-nums font-bold">{ex.score}/{ex.total}</td>
                    <td className="py-2.5 pr-3">
                      <span className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${ex.passed ? 'bg-[#FFE135] text-[#0F0F14]' : 'bg-[#FF5DB1] text-white'}`}>
                        {ex.passed ? 'Passed' : 'Retry'}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">{ex.secondsUsed}s</td>
                    <td className={`py-2.5 pr-3 tabular-nums ${ex.violations > 0 ? 'text-[#FF5DB1] font-bold' : 'text-[#FFE135]'}`}>
                      {ex.violations}/3
                    </td>
                    <td className="py-2.5">
                      {ex.passed ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playDialogOpen();
                            setSelectedCertExam(ex);
                          }}
                          className="btn-3d btn-3d-yellow rounded-lg px-2.5 py-1 text-[11px]"
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                      ) : (
                        <span className="text-white/35 text-xs">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedCertExam && (
        <CertificateModal
          data={buildCertificateData(user, selectedCertExam)}
          onClose={() => setSelectedCertExam(null)}
        />
      )}
    </div>
  );
}
