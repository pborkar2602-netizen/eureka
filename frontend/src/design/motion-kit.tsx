import React, { useEffect, useState, useRef } from 'react';

import { MOTION_TOKENS } from './motion';



/**

 * Hook to detect user's prefers-reduced-motion OS setting

 */

export function usePrefersReducedMotion(): boolean {

  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {

    if (typeof window === 'undefined') return false;

    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  });



  useEffect(() => {

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const handler = (event: MediaQueryListEvent) => setPrefersReduced(event.matches);

    mediaQuery.addEventListener('change', handler);

    return () => mediaQuery.removeEventListener('change', handler);

  }, []);



  return prefersReduced;

}



/**

 * Hook to track tab visibility

 */

export function useTabVisibility(): boolean {

  const [isVisible, setIsVisible] = useState<boolean>(() => {

    if (typeof document === 'undefined') return true;

    return !document.hidden;

  });



  useEffect(() => {

    const handler = () => setIsVisible(!document.hidden);

    document.addEventListener('visibilitychange', handler);

    return () => document.removeEventListener('visibilitychange', handler);

  }, []);



  return isVisible;

}



/**

 * Reveal: Smooth entry with opacity and translateY

 */

export interface RevealProps {

  children: React.ReactNode;

  delayMs?: number;

  durationMs?: number;

  yOffset?: number;

  className?: string;

}



export function Reveal({

  children,

  delayMs = 0,

  durationMs = MOTION_TOKENS.durations.normal,

  yOffset = 20,

  className = '',

}: RevealProps) {

  const prefersReduced = usePrefersReducedMotion();

  const [mounted, setMounted] = useState(false);



  useEffect(() => {

    const timer = setTimeout(() => setMounted(true), delayMs);

    return () => clearTimeout(timer);

  }, [delayMs]);



  if (prefersReduced) {

    return <div className={className}>{children}</div>;

  }



  return (

    <div

      className={className}

      style={{

        opacity: mounted ? 1 : 0,

        transform: mounted ? 'translateY(0px)' : `translateY(${yOffset}px)`,

        transition: `opacity ${durationMs}ms ${MOTION_TOKENS.easings.standard}, transform ${durationMs}ms ${MOTION_TOKENS.easings.standard}`,

        willChange: 'opacity, transform',

      }}

    >

      {children}

    </div>

  );

}



/**

 * Stagger: Container applying staggered reveal to its child items

 */

export interface StaggerProps {

  children: React.ReactNode[];

  staggerMs?: number;

  baseDelayMs?: number;

  className?: string;

}



export function Stagger({

  children,

  staggerMs = 60,

  baseDelayMs = 0,

  className = '',

}: StaggerProps) {

  const prefersReduced = usePrefersReducedMotion();



  if (prefersReduced) {

    return <div className={className}>{children}</div>;

  }



  return (

    <div className={className}>

      {React.Children.map(children, (child, index) => (

        <Reveal key={index} delayMs={baseDelayMs + index * staggerMs}>

          {child}

        </Reveal>

      ))}

    </div>

  );

}



/**

 * CountUp: Numeric countup animation using requestAnimationFrame

 */

export interface CountUpProps {

  value: number;

  durationMs?: number;

  formatter?: (val: number) => string;

  className?: string;

}



export function CountUp({

  value,

  durationMs = MOTION_TOKENS.durations.normal,

  formatter = (v) => Math.round(v).toLocaleString(),

  className = '',

}: CountUpProps) {

  const prefersReduced = usePrefersReducedMotion();

  const isVisible = useTabVisibility();

  const [displayValue, setDisplayValue] = useState<number>(() => (prefersReduced || !isVisible ? value : 0));

  const prevValueRef = useRef<number>(displayValue);



  useEffect(() => {

    if (prefersReduced || !isVisible || durationMs <= 0) {

      setDisplayValue(value);

      prevValueRef.current = value;

      return;

    }



    const startVal = prevValueRef.current;

    const endVal = value;

    const startTime = performance.now();



    let animFrame: number;

    const step = (currentTime: number) => {

      const elapsed = currentTime - startTime;

      const progress = Math.min(elapsed / durationMs, 1);

      // Ease out deceleration

      const eased = 1 - Math.pow(1 - progress, 3);

      const current = startVal + (endVal - startVal) * eased;

      setDisplayValue(current);



      if (progress < 1) {

        animFrame = requestAnimationFrame(step);

      } else {

        prevValueRef.current = endVal;

      }

    };



    animFrame = requestAnimationFrame(step);

    return () => cancelAnimationFrame(animFrame);

  }, [value, durationMs, prefersReduced, isVisible]);



  return <span className={className}>{formatter(displayValue)}</span>;

}


