import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface Cursor {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  lastSeen: string;
}

interface LiveCursorsProps {
  cursors: Cursor[];
  containerRef?: React.RefObject<HTMLElement>;
  showLabels?: boolean;
  className?: string;
}

export function LiveCursors({
  cursors,
  containerRef,
  showLabels = true,
  className,
}: LiveCursorsProps) {
  const [visibleCursors, setVisibleCursors] = useState<Cursor[]>([]);

  // Filter out stale cursors (not seen in last 10 seconds)
  useEffect(() => {
    const checkStale = () => {
      const now = Date.now();
      const active = cursors.filter(cursor => {
        const lastSeen = new Date(cursor.lastSeen).getTime();
        return now - lastSeen < 10000;
      });
      setVisibleCursors(active);
    };

    checkStale();
    const interval = setInterval(checkStale, 1000);
    return () => clearInterval(interval);
  }, [cursors]);

  return (
    <div className={cn("pointer-events-none fixed inset-0 z-50 overflow-hidden", className)}>
      <AnimatePresence>
        {visibleCursors.map(cursor => (
          <motion.div
            key={cursor.id}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ 
              opacity: 1, 
              scale: 1,
              x: cursor.x,
              y: cursor.y,
            }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ 
              type: 'spring', 
              damping: 30, 
              stiffness: 300,
              mass: 0.5,
            }}
            className="absolute top-0 left-0"
            style={{ 
              willChange: 'transform',
            }}
          >
            {/* Cursor SVG */}
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }}
            >
              <path
                d="M5.65376 12.4563L5.65377 12.4564C5.65395 12.4575 5.66252 12.4632 5.67941 12.4716C5.71159 12.4877 5.76543 12.5083 5.83959 12.5279C5.98705 12.5669 6.1929 12.5961 6.43717 12.5961C6.68143 12.5961 6.88729 12.5669 7.03475 12.5279C7.10891 12.5083 7.16275 12.4877 7.19493 12.4716C7.21182 12.4632 7.22039 12.4575 7.22057 12.4564L7.22058 12.4563L12.8 2.35417L18.3794 12.4563L18.3794 12.4564C18.3796 12.4575 18.3882 12.4632 18.4051 12.4716C18.4372 12.4877 18.4911 12.5083 18.5652 12.5279C18.7127 12.5669 18.9186 12.5961 19.1628 12.5961C19.4071 12.5961 19.6129 12.5669 19.7604 12.5279C19.8346 12.5083 19.8884 12.4877 19.9206 12.4716C19.9375 12.4632 19.946 12.4575 19.9462 12.4564L12.8 21.7358L5.65376 12.4563Z"
                fill={cursor.color}
                stroke="white"
                strokeWidth="2"
              />
            </svg>

            {/* Name Label */}
            {showLabels && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute left-4 top-4 px-2 py-0.5 rounded text-xs font-medium text-white whitespace-nowrap"
                style={{ 
                  backgroundColor: cursor.color,
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                }}
              >
                {cursor.name}
              </motion.div>
            )}

            {/* Cursor Trail Effect */}
            <motion.div
              className="absolute w-4 h-4 rounded-full"
              style={{ 
                backgroundColor: cursor.color,
                opacity: 0.3,
                left: 2,
                top: 2,
              }}
              animate={{
                scale: [1, 1.5, 1],
                opacity: [0.3, 0.1, 0.3],
              }}
              transition={{
                duration: 1,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// Hook to track and broadcast cursor position
export function useCursorBroadcast(
  onMove: (position: { x: number; y: number }) => void,
  throttleMs = 50
) {
  useEffect(() => {
    let lastUpdate = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const now = Date.now();
      if (now - lastUpdate < throttleMs) return;
      lastUpdate = now;

      onMove({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [onMove, throttleMs]);
}
