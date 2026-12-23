import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export const ThemeToggle: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`relative inline-flex h-8 w-12 sm:h-10 sm:w-16 shrink-0 cursor-pointer items-center rounded-full border p-0.5 sm:p-1 transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E05A36] ${
        isDark
          ? 'border-white/15 bg-[#123435]'
          : 'border-gray-300/90 bg-[#ECE7DD]'
      } ${className}`}
    >
      {/* Background guide icons */}
      <span className="pointer-events-none flex w-full items-center justify-between px-1 sm:px-1.5">
        <Sun
          className={`h-3 w-3 sm:h-3.5 sm:w-3.5 transition-opacity duration-200 ${
            isDark ? 'text-white/40 opacity-60' : 'opacity-0'
          }`}
        />
        <Moon
          className={`h-3 w-3 sm:h-3.5 sm:w-3.5 transition-opacity duration-200 ${
            isDark ? 'opacity-0' : 'text-[#0F3D3E]/45 opacity-70'
          }`}
        />
      </span>

      {/* Spring sliding thumb */}
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 175, damping: 24, mass: 1.05 }}
        className={`absolute flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full shadow-sm ${
          isDark
            ? 'right-0.5 sm:right-1 bg-[#0F3D3E] text-[#F59E0B] border border-white/15'
            : 'left-0.5 sm:left-1 bg-white text-[#E05A36] border border-gray-200/80'
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isDark ? (
            <motion.span
              key="moon"
              initial={{ rotate: -45, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: 45, scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="flex items-center justify-center"
            >
              <Moon className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-current" />
            </motion.span>
          ) : (
            <motion.span
              key="sun"
              initial={{ rotate: 45, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: -45, scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="flex items-center justify-center"
            >
              <Sun className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.span>
    </button>
  );
};
