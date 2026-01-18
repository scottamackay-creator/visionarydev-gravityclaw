import React, { Suspense, lazy, ComponentProps } from "react";
import { LazyMotion, domAnimation, m } from "framer-motion";

// Re-export LazyMotion and domAnimation for tree-shaking optimization
export { LazyMotion, domAnimation };

// Create optimized motion components using 'm' (smaller bundle)
export const MotionDiv = m.div;
export const MotionSpan = m.span;
export const MotionSection = m.section;
export const MotionArticle = m.article;
export const MotionNav = m.nav;
export const MotionHeader = m.header;
export const MotionFooter = m.footer;
export const MotionMain = m.main;
export const MotionAside = m.aside;
export const MotionUl = m.ul;
export const MotionLi = m.li;
export const MotionButton = m.button;
export const MotionA = m.a;
export const MotionImg = m.img;
export const MotionP = m.p;
export const MotionH1 = m.h1;
export const MotionH2 = m.h2;
export const MotionH3 = m.h3;

// Lazy load AnimatePresence (used less frequently)
export const AnimatePresence = lazy(() =>
  import("framer-motion").then((module) => ({
    default: module.AnimatePresence,
  }))
);

// Provider component that wraps content with LazyMotion
interface MotionProviderProps {
  children: React.ReactNode;
  strict?: boolean;
}

export function MotionProvider({ children, strict = false }: MotionProviderProps) {
  return (
    <LazyMotion features={domAnimation} strict={strict}>
      {children}
    </LazyMotion>
  );
}

// Wrapper for AnimatePresence with Suspense
interface LazyAnimatePresenceProps {
  children: React.ReactNode;
  mode?: "sync" | "wait" | "popLayout";
  initial?: boolean;
  onExitComplete?: () => void;
}

export function LazyAnimatePresence({ children, ...props }: LazyAnimatePresenceProps) {
  return (
    <Suspense fallback={<>{children}</>}>
      <AnimatePresence {...props}>{children}</AnimatePresence>
    </Suspense>
  );
}
