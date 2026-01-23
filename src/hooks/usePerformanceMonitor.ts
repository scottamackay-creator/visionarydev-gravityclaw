import { useCallback, useEffect, useRef, useState } from 'react';

interface PerformanceMetrics {
  renderTime: number;
  memoryUsage: number | null;
  fps: number;
  longTasks: number;
  networkRequests: number;
}

interface ComponentTiming {
  name: string;
  renderTime: number;
  timestamp: number;
}

export function usePerformanceMonitor(componentName?: string) {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    renderTime: 0,
    memoryUsage: null,
    fps: 60,
    longTasks: 0,
    networkRequests: 0,
  });
  
  const renderStartRef = useRef<number>(0);
  const frameTimesRef = useRef<number[]>([]);
  const longTasksRef = useRef<number>(0);
  const componentTimingsRef = useRef<ComponentTiming[]>([]);

  // Track render time
  const startRender = useCallback(() => {
    renderStartRef.current = performance.now();
  }, []);

  const endRender = useCallback(() => {
    const renderTime = performance.now() - renderStartRef.current;
    
    if (componentName) {
      componentTimingsRef.current.push({
        name: componentName,
        renderTime,
        timestamp: Date.now(),
      });
      
      // Keep only last 100 timings
      if (componentTimingsRef.current.length > 100) {
        componentTimingsRef.current = componentTimingsRef.current.slice(-100);
      }
    }
    
    setMetrics(prev => ({ ...prev, renderTime }));
    return renderTime;
  }, [componentName]);

  // Track FPS - only when tab is visible
  useEffect(() => {
    let frameId: number;
    let lastTime = performance.now();
    let isRunning = false;
    
    const measureFps = () => {
      // Stop if tab is hidden
      if (document.visibilityState !== 'visible') {
        isRunning = false;
        return;
      }
      
      const now = performance.now();
      const delta = now - lastTime;
      lastTime = now;
      
      frameTimesRef.current.push(delta);
      if (frameTimesRef.current.length > 60) {
        frameTimesRef.current.shift();
      }
      
      const avgFrameTime = frameTimesRef.current.reduce((a, b) => a + b, 0) / frameTimesRef.current.length;
      const fps = Math.round(1000 / avgFrameTime);
      
      setMetrics(prev => ({ ...prev, fps: Math.min(fps, 120) }));
      
      frameId = requestAnimationFrame(measureFps);
    };
    
    const startMeasuring = () => {
      if (!isRunning && document.visibilityState === 'visible') {
        isRunning = true;
        lastTime = performance.now();
        frameId = requestAnimationFrame(measureFps);
      }
    };
    
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        startMeasuring();
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    startMeasuring();
    
    return () => {
      cancelAnimationFrame(frameId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Track memory usage - only when tab is visible, reduced frequency
  useEffect(() => {
    const updateMemory = () => {
      // Skip if tab is hidden
      if (document.visibilityState !== 'visible') return;
      
      // @ts-expect-error - memory API is non-standard
      const memory = performance.memory;
      if (memory) {
        setMetrics(prev => ({
          ...prev,
          memoryUsage: Math.round(memory.usedJSHeapSize / 1024 / 1024),
        }));
      }
    };
    
    updateMemory();
    // Reduced from 5s to 30s
    const interval = setInterval(updateMemory, 30000);
    return () => clearInterval(interval);
  }, []);

  // Track long tasks
  useEffect(() => {
    if (!('PerformanceObserver' in window)) return;
    
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.duration > 50) {
            longTasksRef.current++;
            setMetrics(prev => ({ ...prev, longTasks: longTasksRef.current }));
          }
        }
      });
      
      observer.observe({ entryTypes: ['longtask'] });
      return () => observer.disconnect();
    } catch {
      // Long task observer not supported
    }
  }, []);

  // Get slow components
  const getSlowComponents = useCallback((threshold = 16) => {
    return componentTimingsRef.current
      .filter(t => t.renderTime > threshold)
      .sort((a, b) => b.renderTime - a.renderTime)
      .slice(0, 10);
  }, []);

  // Report to analytics
  const reportMetrics = useCallback(async () => {
    const slowComponents = getSlowComponents();
    
    console.log('[Performance Report]', {
      ...metrics,
      slowComponents,
    });
    
    return { ...metrics, slowComponents };
  }, [metrics, getSlowComponents]);

  return {
    metrics,
    startRender,
    endRender,
    getSlowComponents,
    reportMetrics,
  };
}
