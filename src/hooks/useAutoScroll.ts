import { useRef, useState, useCallback, useEffect } from 'react';

export interface UseAutoScrollOptions {
  /** Scroll behavior: 'smooth', 'instant', or 'auto' (instant during streaming) */
  behavior?: 'smooth' | 'instant' | 'auto';
  /** Whether auto-scroll is enabled */
  enabled?: boolean;
  /** Distance from bottom (px) to consider "at bottom" - enables auto-scroll when within this threshold */
  threshold?: number;
  /** Whether to scroll on mount */
  scrollOnMount?: boolean;
  /** Whether currently streaming content (uses instant scroll) */
  isStreaming?: boolean;
}

export interface UseAutoScrollReturn {
  /** Ref to attach to the scrollable container */
  scrollRef: React.RefObject<HTMLDivElement>;
  /** Function to scroll to bottom */
  scrollToBottom: (force?: boolean) => void;
  /** Whether user is currently at the bottom */
  isAtBottom: boolean;
  /** Whether user has manually scrolled up */
  isUserScrolledUp: boolean;
}

/**
 * Unified auto-scroll hook for chat components.
 * Provides consistent scroll-to-bottom behavior across the app.
 * 
 * Features:
 * - Smart detection: only auto-scrolls if user is near bottom
 * - Respects user intent: pauses auto-scroll when user scrolls up
 * - Streaming support: uses instant scroll during streaming for smoother updates
 * - Force scroll option: for when you need to scroll regardless of position
 * 
 * @example
 * ```tsx
 * const { scrollRef, scrollToBottom, isAtBottom } = useAutoScroll({
 *   behavior: 'auto',
 *   isStreaming,
 * });
 * 
 * // Scroll when messages change
 * useEffect(() => {
 *   scrollToBottom();
 * }, [messages, scrollToBottom]);
 * 
 * // Use ref on scrollable container
 * <ScrollArea ref={scrollRef}>...</ScrollArea>
 * ```
 */
export function useAutoScroll(options: UseAutoScrollOptions = {}): UseAutoScrollReturn {
  const {
    behavior = 'smooth',
    enabled = true,
    threshold = 100,
    scrollOnMount = true,
    isStreaming = false,
  } = options;

  const scrollRef = useRef<HTMLDivElement>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [isUserScrolledUp, setIsUserScrolledUp] = useState(false);
  const lastScrollTop = useRef(0);
  const isScrollingProgrammatically = useRef(false);

  // Check if we're at the bottom of the scroll container
  const checkIfAtBottom = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return true;
    
    const { scrollTop, scrollHeight, clientHeight } = el;
    return scrollHeight - scrollTop - clientHeight <= threshold;
  }, [threshold]);

  // Scroll to the bottom of the container
  const scrollToBottom = useCallback((force = false) => {
    const el = scrollRef.current;
    if (!el) return;
    if (!enabled && !force) return;
    
    // Only auto-scroll if user hasn't scrolled up (unless forced)
    if (!force && isUserScrolledUp) return;

    // Determine scroll behavior
    let scrollBehavior: ScrollBehavior;
    if (behavior === 'instant' || (behavior === 'auto' && isStreaming)) {
      scrollBehavior = 'auto'; // 'auto' in scrollTo means instant
    } else {
      scrollBehavior = 'smooth';
    }

    isScrollingProgrammatically.current = true;
    
    el.scrollTo({
      top: el.scrollHeight,
      behavior: scrollBehavior,
    });

    // Reset flag after scroll completes
    requestAnimationFrame(() => {
      isScrollingProgrammatically.current = false;
    });
  }, [enabled, behavior, isStreaming, isUserScrolledUp]);

  // Track scroll position and detect user scroll
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const handleScroll = () => {
      const currentScrollTop = el.scrollTop;
      const atBottom = checkIfAtBottom();
      
      setIsAtBottom(atBottom);
      
      // Detect if user scrolled up manually
      if (!isScrollingProgrammatically.current) {
        if (currentScrollTop < lastScrollTop.current && !atBottom) {
          // User scrolled up
          setIsUserScrolledUp(true);
        } else if (atBottom) {
          // User scrolled to bottom, re-enable auto-scroll
          setIsUserScrolledUp(false);
        }
      }
      
      lastScrollTop.current = currentScrollTop;
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, [checkIfAtBottom]);

  // Scroll on mount if enabled
  useEffect(() => {
    if (scrollOnMount) {
      // Small delay to ensure content is rendered
      const timer = setTimeout(() => {
        scrollToBottom(true);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [scrollOnMount, scrollToBottom]);

  return {
    scrollRef,
    scrollToBottom,
    isAtBottom,
    isUserScrolledUp,
  };
}
