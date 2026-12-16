import React from 'react';
import { Crown, X } from 'lucide-react';

export const VipModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-[80] bg-black/80 flex items-center justify-center p-4">
    <section role="dialog" aria-modal="true" aria-labelledby="vip-title" className="w-full max-w-sm rounded-3xl bg-slate-900 border border-purple-300/30 p-6 text-center shadow-2xl">
      <button aria-label="Close VIP" onClick={onClose} className="float-right text-slate-300 p-1"><X className="w-5 h-5" /></button>
      <Crown className="w-10 h-10 text-amber-300 mx-auto mb-3" />
      <h2 id="vip-title" className="text-xl font-black text-white">VIP: Remove Forced Ads</h2>
      <p className="text-sm text-indigo-100 mt-3">VIP removes banner and interstitial ads. Optional rewarded ads remain available.</p>
      <div role="status" className="bg-amber-400/10 border border-amber-300/30 rounded-2xl p-4 mt-4">
        <h3 className="font-bold text-amber-200">Payment unavailable</h3>
        <p className="text-sm text-slate-200 mt-2">Purchases are not available in this build. You have not been charged, and VIP has not been activated.</p>
      </div>
      <button disabled className="w-full rounded-xl py-3 mt-4 bg-white/10 text-slate-400 font-bold">Checkout unavailable</button>
      <button onClick={onClose} className="w-full rounded-xl py-3 mt-2 bg-purple-600 text-white font-bold">Continue Playing</button>
    </section>
  </div>
);
