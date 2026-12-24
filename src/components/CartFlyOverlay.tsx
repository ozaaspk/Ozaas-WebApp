import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { toFastMediaUrl } from '../utils/imagePreload';

export interface FlyingItem {
  id: number;
  image: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

interface CartFlyOverlayProps {
  items: FlyingItem[];
  onComplete: (id: number) => void;
}

export const CartFlyOverlay: React.FC<CartFlyOverlayProps> = ({
  items,
  onComplete,
}) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
    >
      <AnimatePresence>
        {items.map((item) => {
          const midX = (item.startX + item.endX) * 0.52;
          const apexY = Math.min(item.startY, item.endY) - 90;

          return (
            <motion.div
              key={item.id}
              initial={{
                x: item.startX - 32,
                y: item.startY - 32,
                scale: 0.55,
                opacity: 0.9,
                rotate: -6,
              }}
              animate={{
                x: [
                  item.startX - 32,
                  item.startX - 24,
                  midX - 32,
                  item.endX - 32,
                ],
                y: [
                  item.startY - 32,
                  item.startY - 76,
                  apexY,
                  item.endY - 32,
                ],
                scale: [0.55, 1.24, 0.88, 0.22],
                opacity: [0.95, 1, 0.96, 0.25],
                rotate: [-6, -12, 8, 16],
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 0.62,
                times: [0, 0.22, 0.58, 1],
                ease: [0.22, 1, 0.36, 1],
              }}
              onAnimationComplete={() => onComplete(item.id)}
              className="fixed top-0 left-0 h-16 w-16 overflow-hidden rounded-2xl border-2 border-[#E05A36] bg-white shadow-2xl ring-4 ring-[#E05A36]/20"
            >
              <img
                src={toFastMediaUrl(item.image)}
                alt=""
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain p-1.5"
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
