import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { AlertTriangle, Check, Copy, Film, LoaderCircle, ShieldCheck, X } from 'lucide-react';
import { monetization, AdUiState, SimulatedAdState } from '../services/monetization';

export const AdOverlay: React.FC<{ removeAds: boolean }> = ({ removeAds }) => {
  const [simAd, setSimAd] = useState<SimulatedAdState>(null);
  const [adUi, setAdUi] = useState<AdUiState>({ loadingRewarded: false, issue: null });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const unsubscribeSim = monetization.subscribe(setSimAd);
    const unsubscribeUi = monetization.subscribeUi(setAdUi);
    return () => {
      unsubscribeSim();
      unsubscribeUi();
    };
  }, []);

  const isWeb = !Capacitor.isNativePlatform();

  return (
    <>
      {/* Native Android Bottom Banner Reserved Safe Slot (52px) so BannerView never covers game tray */}
      {!isWeb && !removeAds && (
        <div className="w-full h-[52px] shrink-0 bg-slate-950/90 border-t border-white/5" />
      )}

      {/* Simulated Bottom Banner in Browser Preview */}
      {isWeb && !removeAds && (
        <div className="w-full h-[50px] shrink-0 bg-slate-950/95 border-t border-white/10 flex items-center justify-between px-3 text-xs text-slate-300 z-30">
          <div className="flex items-center gap-2">
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold text-[10px] border border-amber-400/30">
              Unity Ads
            </span>
            <span className="truncate text-[11px] text-slate-300">
              Banner Slot (Android APK mein asli Unity Ad aayega)
            </span>
          </div>
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        </div>
      )}

      {/* Rewarded / Interstitial Simulator Modal for PC Testing */}
      {simAd && (
        <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-5">
          <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-slate-800 to-slate-900 border border-white/15 p-6 text-center shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center mx-auto mb-4">
              <Film className="w-7 h-7 text-amber-300" />
            </div>

            <div className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold mb-2">
              {simAd.kind === 'rewarded'
                ? 'Unity Ads • Rewarded Video Preview'
                : 'Unity Ads • Interstitial Preview'}
            </div>

            <h3 className="text-lg font-extrabold text-white mb-1">{simAd.reason}</h3>
            <p className="text-xs text-slate-300 mb-5">
              Browser preview mein ye 3-second simulator hai. Android APK mein yahan live Unity Ads video chalegi.
            </p>

            {simAd.secondsLeft > 0 ? (
              <div className="py-3 px-5 rounded-2xl bg-white/5 border border-white/10 text-amber-300 font-bold text-sm mb-3">
                Reward unlocking in {simAd.secondsLeft}s...
              </div>
            ) : (
              <button
                onClick={() => simAd.resolve(true)}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 font-extrabold text-white shadow-lg active:scale-95 transition"
              >
                {simAd.kind === 'rewarded' ? 'Claim Reward & Close' : 'Continue Game'}
              </button>
            )}

            {simAd.kind === 'rewarded' && simAd.secondsLeft > 0 && (
              <button
                onClick={() => simAd.resolve(false)}
                className="mt-2 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" /> Cancel (Skip Reward)
              </button>
            )}
          </div>
        </div>
      )}

      {adUi.loadingRewarded && (
        <div role="status" className="fixed inset-0 z-[105] bg-black/80 backdrop-blur-sm flex items-center justify-center p-5">
          <div className="rounded-3xl bg-slate-900 border border-white/15 p-6 text-center shadow-2xl">
            <LoaderCircle className="w-8 h-8 text-emerald-300 animate-spin mx-auto mb-3" />
            <p className="font-bold text-white">Ad load ho rahi hai…</p>
            <p className="text-xs text-slate-300 mt-2">Internet slow ho to thora waqt lag sakta hai.</p>
          </div>
        </div>
      )}

      {adUi.issue && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#302044] to-[#140e2e] border border-rose-300/25 p-5 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-200 font-black mb-3">
              <AlertTriangle className="w-5 h-5" /> Ad load nahi hui
            </div>
            <p className="text-sm text-white font-bold mb-1">
              {adUi.issue.stage} · {adUi.issue.code}
            </p>
            <p className="text-xs text-indigo-100 leading-relaxed break-words">
              {adUi.issue.message}
            </p>
            {adUi.issue.placementId && (
              <p className="text-[10px] text-slate-400 mt-2">Placement: {adUi.issue.placementId}</p>
            )}
            <div className="flex gap-2 mt-5">
              <button
                onClick={async () => {
                  const report = monetization.getDiagnosticsReport();
                  try {
                    if (navigator.clipboard?.writeText) {
                      await navigator.clipboard.writeText(report);
                    } else {
                      const field = document.createElement('textarea');
                      field.value = report;
                      field.style.position = 'fixed';
                      field.style.opacity = '0';
                      document.body.appendChild(field);
                      field.select();
                      const copiedReport = document.execCommand('copy');
                      field.remove();
                      if (!copiedReport) throw new Error('Clipboard copy was unavailable.');
                    }
                    setCopied(true);
                  } catch {
                    setCopied(false);
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-white/10 text-slate-100 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Report copied' : 'Copy diagnostic'}
              </button>
              <button
                onClick={() => { setCopied(false); monetization.dismissIssue(); }}
                className="flex-1 py-2.5 rounded-xl bg-indigo-500 text-white text-xs font-bold"
              >
                Theek hai
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
