import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { scrollToTopSafely } from '../utils/scroll';

interface ScrollToTopButtonProps {
  hidden?: boolean;
}

const RADIUS = 21;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export const ScrollToTopButton: React.FC<ScrollToTopButtonProps> = ({
  hidden = false,
}) => {
  const [visible, setVisible] = useState(false);
  const progressCircleRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    let rafId = 0;

    const readScrollMetrics = () => {
      const scrollTop =
        window.scrollY || document.documentElement.scrollTop || 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const nextVisible = scrollTop > 220;
      const progress = Math.min(1, Math.max(0, scrollTop / maxScroll));

      setVisible((prev) => (prev !== nextVisible ? nextVisible : prev));

      if (progressCircleRef.current) {
        progressCircleRef.current.style.strokeDashoffset = String(
          CIRCUMFERENCE * (1 - progress)
        );
      }
    };

    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        readScrollMetrics();
      });
    };

    readScrollMetrics();

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  const shouldShow = visible && !hidden;

  return (
    <div
      className={`fixed bottom-[68px] left-3.5 md:bottom-6 md:left-6 z-30 transition-all duration-200 ease-out ${
        shouldShow
          ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
          : 'opacity-0 translate-y-4 scale-90 pointer-events-none'
      }`}
    >
      <button
        type="button"
        onClick={scrollToTopSafely}
        aria-label="Scroll back to top"
        tabIndex={shouldShow ? 0 : -1}
        className="ozaas-float-up group relative flex h-12 w-12 sm:h-[52px] sm:w-[52px] flex-col items-center justify-center rounded-full bg-[#0F3D3E]/95 dark:bg-[#0D2728]/95 text-white shadow-[0_10px_28px_rgba(15,61,62,0.32)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.55)] border border-white/15 backdrop-blur-sm transition-transform duration-150 hover:scale-105 active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E05A36] dark:focus-visible:ring-[#F59E0B]"
      >
        {/* Circular Scroll Progress Halo updated directly via SVG ref (zero re-renders on scroll) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
        >
          <circle
            cx="24"
            cy="24"
            r={RADIUS}
            fill="none"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="2.5"
          />
          <circle
            ref={progressCircleRef}
            cx="24"
            cy="24"
            r={RADIUS}
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE}
          />
        </svg>

        <span
          aria-hidden="true"
          className="ozaas-arrow-nudge relative z-10 flex items-center justify-center"
        >
          <ArrowUp className="h-4 w-4 text-[#FDBA74] group-hover:text-white transition-colors" />
        </span>
        <span className="relative z-10 text-[9px] font-extrabold leading-none tracking-widest uppercase text-white/95">
          UP
        </span>
      </button>
    </div>
  );
};
