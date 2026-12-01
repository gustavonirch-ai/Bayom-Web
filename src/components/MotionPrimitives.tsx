import React, { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'motion/react';

export const BAYOM_EASE = [0.16, 1, 0.3, 1] as const;

export const BAYOM_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 30,
  mass: 0.8,
};

export const BAYOM_SNAPPY_SPRING = {
  type: 'spring' as const,
  stiffness: 440,
  damping: 32,
};

export function forceScrollTop(): void {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

/**
 * Ensures normal route transitions jump straight to the top (ignoring CSS smooth-scroll),
 * while hash navigation (e.g. /#produto) smoothly scrolls to the target section.
 */
export const ScrollManager: React.FC = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useLayoutEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const scrollToTarget = () => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return true;
        }
        return false;
      };
      if (!scrollToTarget()) {
        const timer = window.setTimeout(scrollToTarget, 80);
        return () => window.clearTimeout(timer);
      }
      return;
    }

    forceScrollTop();
    const raf = window.requestAnimationFrame(forceScrollTop);
    return () => window.cancelAnimationFrame(raf);
  }, [pathname, hash]);

  return null;
};

interface MotionRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

export const MotionReveal: React.FC<MotionRevealProps> = ({
  children,
  className = '',
  delay = 0,
  yOffset = 18,
}) => (
  <motion.div
    initial={{ opacity: 0, y: yOffset }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.12 }}
    transition={{ duration: 0.42, delay, ease: BAYOM_EASE }}
    className={className}
  >
    {children}
  </motion.div>
);

interface MotionStaggerGridProps {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}

export const MotionStaggerGrid: React.FC<MotionStaggerGridProps> = ({
  children,
  className = '',
  stagger = 0.055,
}) => (
  <motion.div
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, amount: 0.08 }}
    variants={{
      hidden: {},
      visible: {
        transition: { staggerChildren: stagger },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

export const MotionStaggerItem: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 16 },
      visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.36, ease: BAYOM_EASE },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

interface MotionCardProps {
  children: React.ReactNode;
  className?: string;
}

export const MotionCard: React.FC<MotionCardProps> = ({ children, className = '' }) => (
  <motion.div
    whileHover={{ y: -4, transition: { duration: 0.18, ease: BAYOM_EASE } }}
    whileTap={{ scale: 0.99 }}
    className={className}
  >
    {children}
  </motion.div>
);
