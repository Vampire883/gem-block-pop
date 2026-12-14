import React, { useState } from 'react';
import {
  ExternalLink,
  HelpCircle,
  Music,
  Shield,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { APP_CONFIG } from '../config/appConfig';
import { PlayerProfile } from '../types/game';

interface SettingsModalProps {
  profile: PlayerProfile;
  onClose: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleHaptics: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  profile,
  onClose,
  onToggleSound,
  onToggleMusic,
  onToggleHaptics,
}) => {
  const [showPrivacy, setShowPrivacy] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#211e52] to-[#110f2b] border border-white/15 p-5 shadow-2xl animate-popIn">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-black text-white">Settings & Guide</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!showPrivacy ? (
          <div className="space-y-2.5">
            {/* Sound Toggle */}
            <button
              onClick={onToggleSound}
              className="w-full p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                {profile.soundEnabled ? (
                  <Volume2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <VolumeX className="w-5 h-5 text-rose-400" />
                )}
                <span className="text-sm font-bold text-white">Sound Effects</span>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${
                  profile.soundEnabled
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {profile.soundEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* Ambient Music Toggle */}
            <button
              onClick={onToggleMusic}
              className="w-full p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <Music className="w-5 h-5 text-amber-300" />
                <span className="text-sm font-bold text-white">Relaxing Music</span>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${
                  profile.musicEnabled
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-slate-500/20 text-slate-300'
                }`}
              >
                {profile.musicEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* Vibration Toggle */}
            <button
              onClick={onToggleHaptics}
              className="w-full p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <Smartphone className="w-5 h-5 text-sky-400" />
                <span className="text-sm font-bold text-white">Touch Vibration</span>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${
                  profile.hapticsEnabled
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-slate-500/20 text-slate-300'
                }`}
              >
                {profile.hapticsEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* How to Play */}
            <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-400/20 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300 uppercase">
                <HelpCircle className="w-4 h-4" /> Kaise Khelein (All Ages)
              </div>
              <p className="text-xs text-indigo-100 leading-relaxed">
                1. Neeche se blocks utha kar 10x10 board par rakhein.
                <br />
                2. Poori seedhi ya aari line bharne par blocks pop ho jayenge!
                <br />
                3. Lagataar lines todne par <b>Combo Bonus</b> aur <b>Coins</b> milte hain.
                <br />
                4. Mushkil waqt mein <b>Hammer</b>, <b>Bomb</b>, <b>Rotate</b> ya <b>Tray</b> use karein!
              </p>
            </div>

            {/* Privacy Policy */}
            <button
              onClick={() => setShowPrivacy(true)}
              className="w-full p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between text-xs font-bold text-indigo-200"
            >
              <span className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                Privacy Policy & Ad Info
              </span>
              <span>View →</span>
            </button>

            <div className="text-center text-[11px] text-slate-400 pt-1">
              {APP_CONFIG.appName} v{APP_CONFIG.version} • AdMob:{' '}
              {APP_CONFIG.admob.useTestAds ? 'Safe Test Mode' : 'Live Production'}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold text-amber-300">Privacy & Data Notice</h3>
            <p className="text-xs text-indigo-100 leading-relaxed">
              Gem Block Pop stores your game scores, unlocked themes, achievements, and level
              progress locally on your device. Advertising is powered by Google AdMob in
              accordance with Google Play Families & Data Safety policies.
            </p>
            <a
              href={APP_CONFIG.privacyPolicyUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300 underline"
            >
              Open Full Privacy Policy Page <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              onClick={() => setShowPrivacy(false)}
              className="w-full py-2.5 rounded-xl bg-indigo-500 text-white font-bold text-xs"
            >
              Back to Settings
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
