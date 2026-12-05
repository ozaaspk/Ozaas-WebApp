import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'drawer' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'drawer'
            ? 'w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-[#0F3D3E] dark:bg-[#165B5C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#165B5C] whitespace-nowrap shrink-0'
            : 'min-h-[40px] flex items-center gap-1.5 rounded-xl border border-[#0F3D3E]/20 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3 py-2 text-xs font-semibold text-[#0F3D3E] dark:text-[#FAF9F6] transition hover:bg-[#0F3D3E]/5 dark:hover:bg-white/10 whitespace-nowrap shrink-0'
        }
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'drawer'
              ? 'w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-[#0F3D3E]/20 dark:border-white/15 bg-white dark:bg-[#0D2728] px-4 py-2.5 text-sm font-semibold text-[#0F3D3E] dark:text-[#FAF9F6] transition hover:bg-[#0F3D3E]/5 dark:hover:bg-white/10 whitespace-nowrap shrink-0'
              : 'min-h-[40px] flex items-center gap-1.5 rounded-xl border border-[#0F3D3E]/20 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3 py-2 text-xs font-semibold text-[#0F3D3E] dark:text-[#FAF9F6] transition hover:bg-[#0F3D3E]/5 dark:hover:bg-white/10 whitespace-nowrap shrink-0'
          }
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] p-6 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[#0F3D3E] dark:text-[#FAF9F6]">
                  Install OZAAS App
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-gray-500 dark:text-[#FAF9F6]/70 hover:bg-gray-100 dark:hover:bg-white/10"
                  aria-label="Close install guide"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-gray-600 dark:text-[#FAF9F6]/80">
                <li>1. Tap the Share icon in your Safari toolbar.</li>
                <li>2. Scroll down and select Add to Home Screen.</li>
                <li>3. Tap Add to launch OZAAS like a native app.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0F3D3E] py-2.5 text-sm font-semibold text-white hover:bg-[#165B5C]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#0F3D3E] px-3.5 py-2 text-xs font-medium text-white shadow-lg border border-white/15"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" />
      <span>Offline Mode — Browsing cached OZAAS catalog</span>
    </div>
  );
};
