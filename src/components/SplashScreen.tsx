import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTheme } from '../context/ThemeContext';

interface SplashScreenProps {
  visible: boolean;
  onFinish: () => void;
}

const EMBLEM_SRC = '/assets/ozaas-emblem.png';

export const SplashScreen: React.FC<SplashScreenProps> = ({
  visible,
  onFinish,
}) => {
  const { isDark } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const durationMs = prefersReducedMotion ? 160 : 1250;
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
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          onClick={onFinish}
          className={`fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center px-6 select-none overflow-hidden transition-colors duration-200 ${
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
                ? 'bg-[radial-gradient(circle_at_center,rgba(22,91,92,0.45)_0%,rgba(7,26,27,0.98)_68%)]'
                : 'bg-[radial-gradient(circle_at_center,rgba(224,90,54,0.08)_0%,rgba(15,61,62,0.04)_38%,rgba(250,249,246,1)_72%)]'
            }`}
          />

          <div className="relative z-10 flex flex-col items-center">
            {/* Combined Logo + Title Lockup (transparent background, zero box) */}
            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 1, scale: 1 }
                  : { opacity: 0.75, scale: 0.82 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1, scale: 1 }
                  : { opacity: 1, scale: [0.82, 1.06, 0.99, 1] }
              }
              transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center justify-center gap-3.5 sm:gap-5"
            >
              {/* Transparent Emblem zooms in cleanly while sliding from the left */}
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { x: 0, opacity: 1, scale: 1, rotate: 0 }
                    : { x: -56, opacity: 0, scale: 0.42, rotate: -6 }
                }
                animate={
                  prefersReducedMotion
                    ? { x: 0, opacity: 1, scale: 1, rotate: 0 }
                    : { x: 0, opacity: 1, scale: [0.42, 1.15, 0.96, 1.03, 1], rotate: 0 }
                }
                transition={{
                  duration: 0.72,
                  times: [0, 0.45, 0.72, 0.88, 1],
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative flex items-center justify-center shrink-0"
              >
                {!imgFailed ? (
                  <img
                    src={EMBLEM_SRC}
                    alt="OZAAS Emblem"
                    referrerPolicy="no-referrer"
                    loading="eager"
                    decoding="sync"
                    fetchPriority="high"
                    onError={() => setImgFailed(true)}
                    className={`h-14 sm:h-[72px] w-auto object-contain select-none ${
                      isDark
                        ? 'drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)]'
                        : 'drop-shadow-[0_10px_22px_rgba(15,61,62,0.14)]'
                    }`}
                  />
                ) : (
                  <svg
                    width="56"
                    height="56"
                    viewBox="0 0 64 64"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className={isDark ? 'text-white' : 'text-[#0F3D3E]'}
                  >
                    <rect
                      x="14"
                      y="12"
                      width="36"
                      height="46"
                      rx="6"
                      stroke="currentColor"
                      strokeWidth="3"
                    />
                    <rect
                      x="29"
                      y="24"
                      width="7"
                      height="24"
                      rx="2"
                      fill="#E05A36"
                    />
                  </svg>
                )}
              </motion.div>

              {/* Center hairline bridge animating open when emblem & title meet */}
              <motion.span
                aria-hidden="true"
                initial={
                  prefersReducedMotion
                    ? { scaleY: 1, opacity: 0.4 }
                    : { scaleY: 0, opacity: 0 }
                }
                animate={{ scaleY: 1, opacity: 0.35 }}
                transition={{
                  duration: 0.35,
                  delay: prefersReducedMotion ? 0 : 0.22,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`h-11 sm:h-14 w-px origin-center rounded-full ${
                  isDark ? 'bg-[#FAF9F6]' : 'bg-[#0F3D3E]'
                }`}
              />

              {/* Brand Title + Subtitle slide in from the right to lock together */}
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { x: 0, opacity: 1, scale: 1 }
                    : { x: 56, opacity: 0, scale: 0.92 }
                }
                animate={{ x: 0, opacity: 1, scale: 1 }}
                transition={{
                  type: 'spring',
                  stiffness: 240,
                  damping: 23,
                  delay: prefersReducedMotion ? 0 : 0.06,
                }}
                className="flex flex-col text-left leading-none"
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
                      : { opacity: 0, letterSpacing: '0.16em' }
                  }
                  animate={{ opacity: 1, letterSpacing: '0.28em' }}
                  transition={{
                    duration: 0.28,
                    delay: prefersReducedMotion ? 0 : 0.14,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`mt-1.5 text-[10px] sm:text-xs font-bold uppercase ${
                    isDark ? 'text-[#F59E0B]' : 'text-[#E05A36]'
                  }`}
                >
                  IDEAS LIFE
                </motion.span>
              </motion.div>
            </motion.div>

            {/* Smooth hairline loading sweep */}
            <div
              className={`mt-7 w-48 sm:w-60 overflow-hidden rounded-full h-[3px] ${
                isDark ? 'bg-white/12' : 'bg-[#0F3D3E]/12'
              }`}
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: prefersReducedMotion ? 0.14 : 1.05,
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
