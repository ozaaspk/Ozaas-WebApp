import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTheme } from '../context/ThemeContext';
import { OZAAS_SPLASH_EMBLEM_DATA_URL } from '../assets/ozaasSplashEmblem';

interface SplashScreenProps {
  visible: boolean;
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  visible,
  onFinish,
}) => {
  const { isDark } = useTheme();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!visible) return;
    const durationMs = prefersReducedMotion ? 200 : 2650;
    const timer = window.setTimeout(() => {
      onFinish();
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [visible, prefersReducedMotion, onFinish]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.02 }}
          transition={{ duration: prefersReducedMotion ? 0.15 : 0.55, ease: [0.22, 1, 0.36, 1] }}
          onClick={onFinish}
          className={`fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center px-6 select-none overflow-hidden transition-colors duration-300 ${
            isDark
              ? 'bg-[#071A1B] text-[#FAF9F6]'
              : 'bg-[#FAF9F6] text-[#112425]'
          }`}
          role="status"
          aria-label="Loading OZAAS Store"
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 ${
              isDark
                ? 'bg-[radial-gradient(circle_at_center,rgba(22,91,92,0.5)_0%,rgba(7,26,27,0.98)_68%)]'
                : 'bg-[radial-gradient(circle_at_center,rgba(224,90,54,0.09)_0%,rgba(15,61,62,0.04)_42%,rgba(250,249,246,1)_74%)]'
            }`}
          />

          <div className="relative z-10 flex flex-col items-center">
            {/* Combined Logo Emblem + Title Lockup */}
            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 1, scale: 1 }
                  : { opacity: 0.9, scale: 0.92 }
              }
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center justify-center gap-3.5 sm:gap-5"
            >
              {/* Instant-loaded embedded OZAAS Emblem (never blanks out on refresh) */}
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { x: 0, opacity: 1, scale: 1 }
                    : { x: -38, opacity: 0, scale: 0.78 }
                }
                animate={{ x: 0, opacity: 1, scale: 1 }}
                transition={{
                  duration: 1.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative flex items-center justify-center shrink-0"
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -inset-2 rounded-full blur-xl ${
                    isDark ? 'bg-[#F59E0B]/15' : 'bg-[#E05A36]/12'
                  }`}
                />
                <img
                  src={OZAAS_SPLASH_EMBLEM_DATA_URL}
                  alt="OZAAS Logo"
                  width={128}
                  height={72}
                  decoding="async"
                  draggable={false}
                  className="relative z-10 block h-14 w-[99px] sm:h-[72px] sm:w-[128px] shrink-0 object-contain select-none"
                />
              </motion.div>

              {/* Center hairline divider opening gracefully */}
              <motion.span
                aria-hidden="true"
                initial={
                  prefersReducedMotion
                    ? { scaleY: 1, opacity: 0.4 }
                    : { scaleY: 0, opacity: 0 }
                }
                animate={{ scaleY: 1, opacity: 0.4 }}
                transition={{
                  duration: 0.75,
                  delay: prefersReducedMotion ? 0 : 0.35,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`h-11 sm:h-14 w-px shrink-0 origin-center rounded-full ${
                  isDark ? 'bg-[#FAF9F6]' : 'bg-[#0F3D3E]'
                }`}
              />

              {/* Brand Title + Subtitle gliding in from the right */}
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { x: 0, opacity: 1 }
                    : { x: 34, opacity: 0 }
                }
                animate={{ x: 0, opacity: 1 }}
                transition={{
                  duration: 1.0,
                  delay: prefersReducedMotion ? 0 : 0.25,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex flex-col text-left leading-none shrink-0"
              >
                <span
                  className={`font-display text-3xl sm:text-5xl font-bold tracking-tight ${
                    isDark ? 'text-white' : 'text-[#0F3D3E]'
                  }`}
                >
                  OZAAS
                </span>
                <motion.span
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1, letterSpacing: '0.28em' }
                      : { opacity: 0, letterSpacing: '0.14em' }
                  }
                  animate={{ opacity: 1, letterSpacing: '0.28em' }}
                  transition={{
                    duration: 0.85,
                    delay: prefersReducedMotion ? 0 : 0.5,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`mt-1.5 text-[10px] sm:text-xs font-bold uppercase ${
                    isDark ? 'text-[#F59E0B]' : 'text-[#E05A36]'
                  }`}
                >
                  IDEAS LIFE
                </motion.span>
              </motion.div>
            </motion.div>

            {/* Slow smooth gradient loading sweep */}
            <div
              className={`mt-8 w-52 sm:w-64 overflow-hidden rounded-full h-[3px] ${
                isDark ? 'bg-white/15' : 'bg-[#0F3D3E]/12'
              }`}
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: prefersReducedMotion ? 0.16 : 2.15,
                  delay: prefersReducedMotion ? 0 : 0.15,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ transformOrigin: 'left' }}
                className={`h-full w-full bg-gradient-to-r ${
                  isDark
                    ? 'from-[#E05A36] via-[#F59E0B] to-[#5EEAD4]'
                    : 'from-[#0F3D3E] via-[#E05A36] to-[#F59E0B]'
                }`}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
