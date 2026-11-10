/**
 * Monetization & Freemium UI Gate: Upgrade to Pro Lounge Modal
 * Features:
 * 1. Permanent Custom Room URL (synclounge.tv/vip/your-room)
 * 2. Unlimited 4K/HDR Local File Sync
 * 3. Ticketed VIP Watch-Party Gate (charge admission per viewer)
 */

import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Check,
  Globe,
  Film,
  Ticket,
  ShieldCheck,
  CreditCard,
  Zap,
} from 'lucide-react';

interface ProUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  isAlreadyPro?: boolean;
  onApplyUpgrade: (vanityUrl: string) => void;
}

export const ProUpgradeModal: React.FC<ProUpgradeModalProps> = ({
  isOpen,
  onClose,
  roomId,
  isAlreadyPro,
  onApplyUpgrade,
}) => {
  const [vanityInput, setVanityInput] = useState(`cinephile-${roomId.toLowerCase()}`);
  const [ticketPriceInput, setTicketPriceInput] = useState('9.99');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSimulateCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    setTimeout(() => {
      setIsProcessing(false);
      setIsSuccess(true);
      const url = `synclounge.tv/vip/${vanityInput.trim() || roomId.toLowerCase()}`;
      onApplyUpgrade(url);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-neutral-900 border border-white/10 rounded-3xl p-6 shadow-2xl overflow-hidden">
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 via-rose-500 to-purple-600" />
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 bg-rose-500/10 blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-2 rounded-full text-neutral-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {isSuccess ? (
          <div className="text-center py-6 flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mb-4 animate-bounce">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Welcome to SyncLounge Pro!</h3>
            <p className="text-xs text-neutral-300 max-w-md mb-6 leading-relaxed">
              Your room has been upgraded. You now have unlimited 4K local sync, ticketed watch-party controls, and your custom room URL:
            </p>

            <div className="px-4 py-2 bg-neutral-950 rounded-xl border border-white/10 font-mono text-rose-300 text-xs mb-6 select-all">
              https://synclounge.tv/vip/{vanityInput || roomId.toLowerCase()}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-rose-500/30 cursor-pointer"
            >
              Enter Pro Lounge
            </button>
          </div>
        ) : (
          <form onSubmit={handleSimulateCheckout} className="flex flex-col gap-5">
            {/* Modal Header */}
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/20 to-rose-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>SyncLounge VIP Pass</span>
              </div>
              <h2 className="text-2xl font-black text-white tracking-tight">Upgrade to Pro Lounge</h2>
              <p className="text-xs text-neutral-400 mt-1">
                Unlock high-bitrate sync, custom URLs, and monetization tools for your movie club.
              </p>
            </div>

            {/* 3 Monetizable Perks Grid */}
            <div className="grid gap-3">
              {/* Perk 1: Permanent Custom URL */}
              <div className="bg-neutral-950/80 border border-white/5 p-3.5 rounded-2xl flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Globe className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-0.5">
                    <h4 className="text-xs font-bold text-neutral-200">Permanent Custom Room URL</h4>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                      Included
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-400 mb-2">
                    Claim a memorable vanity address that never expires for your watch parties.
                  </p>
                  <div className="flex items-center gap-1.5 text-xs font-mono bg-neutral-900 px-2.5 py-1.5 rounded-xl border border-white/5">
                    <span className="text-neutral-500">synclounge.tv/vip/</span>
                    <input
                      type="text"
                      value={vanityInput}
                      onChange={(e) => setVanityInput(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ''))}
                      placeholder="your-custom-slug"
                      className="bg-transparent text-rose-300 font-mono text-xs outline-none flex-1"
                    />
                  </div>
                </div>
              </div>

              {/* Perk 2: Unlimited 4K Local File Sync */}
              <div className="bg-neutral-950/80 border border-white/5 p-3.5 rounded-2xl flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Film className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-0.5">
                    <h4 className="text-xs font-bold text-neutral-200">Unlimited 4K/HDR Local File Sync</h4>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                      Lossless
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    Zero compression, no file-size limits, and zero cloud upload wait. Sync 50GB .mkv movie rips seamlessly.
                  </p>
                </div>
              </div>

              {/* Perk 3: Ticketed VIP Watch-Party Gate */}
              <div className="bg-neutral-950/80 border border-white/5 p-3.5 rounded-2xl flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Ticket className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-0.5">
                    <h4 className="text-xs font-bold text-neutral-200">Ticketed VIP Paywall Gate</h4>
                    <span className="text-[10px] font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded">
                      Monetize
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-400 mb-2">
                    Charge admission to your premiere watch party with built-in ticket locks.
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-neutral-400">Ticket price:</span>
                    <div className="flex items-center gap-1 bg-neutral-900 px-2 py-1 rounded-lg border border-white/5 text-xs font-mono">
                      <span className="text-neutral-500">$</span>
                      <input
                        type="text"
                        value={ticketPriceInput}
                        onChange={(e) => setTicketPriceInput(e.target.value)}
                        className="w-12 bg-transparent text-white font-mono text-xs outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Pricing CTA */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/10">
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-black text-white">$4.99</span>
                  <span className="text-xs text-neutral-400">/ room / month</span>
                </div>
                <span className="text-[10px] text-neutral-500">Cancel anytime. Instant activation.</span>
              </div>

              <button
                type="submit"
                disabled={isProcessing}
                className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-amber-400 via-rose-500 to-pink-600 hover:from-amber-500 hover:to-pink-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition shadow-xl shadow-rose-500/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <Zap className="w-4 h-4 animate-spin" />
                    <span>Activating Pro Lounge...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>Activate Pro Access</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
