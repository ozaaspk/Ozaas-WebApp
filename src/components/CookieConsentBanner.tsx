import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Cookie, ShieldCheck } from 'lucide-react';
import { AppRoute } from '../types/store';

const CONSENT_STORAGE_KEY = 'ozaas_cookie_consent_v1';

interface CookieConsentBannerProps {
  onOpenPrivacy: (route: AppRoute) => void;
  hidden?: boolean;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  onOpenPrivacy,
  hidden = false,
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!saved) {
        const timer = window.setTimeout(() => setVisible(true), 1200);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const savePreference = (choice: 'accepted' | 'essential') => {
    try {
      window.localStorage.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify({ choice, updatedAt: new Date().toISOString() })
      );
    } catch {
      // Ignore storage access errors
    }
    setVisible(false);
  };

  if (hidden) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          aria-label="Cookie and Advertising Consent"
          className="fixed bottom-[64px] md:bottom-5 right-3 left-3 sm:left-auto sm:right-5 sm:max-w-md z-40 rounded-2xl border border-gray-200 dark:border-white/15 bg-white/95 dark:bg-[#0D2728]/95 backdrop-blur-md p-4 shadow-xl"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F3D3E]/10 dark:bg-[#5EEAD4]/15 text-[#0F3D3E] dark:text-[#5EEAD4]">
              <Cookie className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-[#112425] dark:text-[#FAF9F6]">
                  Cookies &amp; Privacy Notice
                </p>
                <ShieldCheck className="h-3.5 w-3.5 text-[#15803D] dark:text-[#4ADE80]" />
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-gray-600 dark:text-[#FAF9F6]/75">
                OZAAS uses essential storage for your shopping bag and delivery
                location, and Analytics, Meta Pixel &amp; Google AdSense cookies to
                improve products and keep content relevant.{' '}
                <button
                  type="button"
                  onClick={() => onOpenPrivacy('privacy')}
                  className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline hover:opacity-80"
                >
                  Privacy Policy
                </button>
              </p>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => savePreference('essential')}
                  className="min-h-[36px] flex-1 rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 py-1.5 text-[11px] font-semibold text-[#112425] dark:text-[#FAF9F6] hover:bg-gray-100 dark:hover:bg-white/10 transition"
                >
                  Essential Only
                </button>
                <button
                  type="button"
                  onClick={() => savePreference('accepted')}
                  className="min-h-[36px] flex-1 rounded-xl bg-emerald-luxury px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs hover:opacity-95 transition"
                >
                  Accept Cookies
                </button>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
