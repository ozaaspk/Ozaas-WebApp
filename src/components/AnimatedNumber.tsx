import React, { useEffect, useRef } from 'react';

interface ActiveJob {
  el: HTMLElement;
  from: number;
  to: number;
  startTime: number;
  duration: number;
  decimals: number;
  useGrouping: boolean;
  padTo: number;
  prefix: string;
  suffix: string;
  current: number;
  onFinish?: () => void;
}

const activeJobs = new Map<HTMLElement, ActiveJob>();
let rafHandle: number | null = null;

function formatNumberValue(
  val: number,
  decimals: number,
  useGrouping: boolean,
  padTo: number,
  prefix: string,
  suffix: string
): string {
  const safeVal = Number.isFinite(val) ? val : 0;
  let core: string;

  if (decimals > 0) {
    const fixed = Number(safeVal.toFixed(decimals));
    core = useGrouping
      ? fixed.toLocaleString('en-PK', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : fixed.toFixed(decimals);
  } else {
    const rounded = Math.round(safeVal);
    core = useGrouping ? rounded.toLocaleString('en-PK') : String(rounded);
    if (padTo > 0 && !useGrouping && rounded >= 0) {
      core = String(rounded).padStart(padTo, '0');
    }
  }

  return `${prefix}${core}${suffix}`;
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

function stepAllJobs(now: number) {
  rafHandle = null;
  const completed: HTMLElement[] = [];

  activeJobs.forEach((job, el) => {
    if (!el.isConnected) {
      completed.push(el);
      return;
    }
    const elapsed = Math.max(0, now - job.startTime);
    const progress = job.duration <= 0 ? 1 : Math.min(1, elapsed / job.duration);
    const eased = easeOutQuart(progress);
    const nextVal = job.from + (job.to - job.from) * eased;
    job.current = nextVal;
    el.textContent = formatNumberValue(
      progress >= 1 ? job.to : nextVal,
      job.decimals,
      job.useGrouping,
      job.padTo,
      job.prefix,
      job.suffix
    );
    if (progress >= 1) {
      job.current = job.to;
      job.onFinish?.();
      completed.push(el);
    }
  });

  completed.forEach((el) => activeJobs.delete(el));

  if (activeJobs.size > 0 && typeof window !== 'undefined') {
    rafHandle = window.requestAnimationFrame(stepAllJobs);
  }
}

function scheduleJob(job: ActiveJob) {
  activeJobs.set(job.el, job);
  if (rafHandle === null && typeof window !== 'undefined') {
    rafHandle = window.requestAnimationFrame(stepAllJobs);
  }
}

// Shared IntersectionObserver across all AnimatedNumber elements (zero per-element observer overhead)
type VisibilityCallback = () => void;
const visibilityCallbacks = new WeakMap<Element, VisibilityCallback>();
let sharedObserver: IntersectionObserver | null = null;

function getSharedObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    return null;
  }
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const cb = visibilityCallbacks.get(entry.target);
            if (cb) {
              visibilityCallbacks.delete(entry.target);
              sharedObserver?.unobserve(entry.target);
              cb();
            }
          }
        }
      },
      { rootMargin: '80px 0px', threshold: 0.01 }
    );
  }
  return sharedObserver;
}

export interface AnimatedNumberProps {
  value: number;
  startFrom?: number;
  durationMs?: number;
  decimals?: number;
  useGrouping?: boolean;
  padTo?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  startFrom = 10,
  durationMs = 1750,
  decimals = 0,
  useGrouping = true,
  padTo = 0,
  prefix = '',
  suffix = '',
  className = '',
}) => {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const hasStartedInitialRef = useRef(false);
  const currentValueRef = useRef<number>(startFrom);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    const target = Number.isFinite(value) ? value : 0;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      hasStartedInitialRef.current = true;
      currentValueRef.current = target;
      el.textContent = formatNumberValue(
        target,
        decimals,
        useGrouping,
        padTo,
        prefix,
        suffix
      );
      return;
    }

    const startAnimation = (fromVal: number, duration: number) => {
      el.textContent = formatNumberValue(
        fromVal,
        decimals,
        useGrouping,
        padTo,
        prefix,
        suffix
      );
      if (Math.abs(target - fromVal) < 0.0001) {
        currentValueRef.current = target;
        el.textContent = formatNumberValue(
          target,
          decimals,
          useGrouping,
          padTo,
          prefix,
          suffix
        );
        return;
      }

      scheduleJob({
        el,
        from: fromVal,
        to: target,
        startTime: performance.now(),
        duration,
        decimals,
        useGrouping,
        padTo,
        prefix,
        suffix,
        current: fromVal,
        onFinish: () => {
          currentValueRef.current = target;
        },
      });
    };

    if (!hasStartedInitialRef.current) {
      const initialStart = startFrom;
      currentValueRef.current = initialStart;
      el.textContent = formatNumberValue(
        initialStart,
        decimals,
        useGrouping,
        padTo,
        prefix,
        suffix
      );

      const observer = getSharedObserver();
      if (!observer) {
        hasStartedInitialRef.current = true;
        startAnimation(initialStart, durationMs);
        return;
      }

      visibilityCallbacks.set(el, () => {
        if (!hasStartedInitialRef.current) {
          hasStartedInitialRef.current = true;
          startAnimation(initialStart, durationMs);
        }
      });
      observer.observe(el);

      return () => {
        visibilityCallbacks.delete(el);
        observer.unobserve(el);
        activeJobs.delete(el);
      };
    }

    // Subsequent live value updates count smoothly from currently shown value
    const ongoing = activeJobs.get(el);
    const fromCurrent = ongoing ? ongoing.current : currentValueRef.current;
    startAnimation(fromCurrent, Math.min(950, Math.round(durationMs * 0.55)));

    return () => {
      activeJobs.delete(el);
    };
  }, [value, startFrom, durationMs, decimals, useGrouping, padTo, prefix, suffix]);

  const safeTarget = Number.isFinite(value) ? value : 0;
  const targetText = formatNumberValue(
    safeTarget,
    decimals,
    useGrouping,
    padTo,
    prefix,
    suffix
  );
  const startText = formatNumberValue(
    startFrom,
    decimals,
    useGrouping,
    padTo,
    prefix,
    suffix
  );
  const reserveText =
    targetText.length >= startText.length ? targetText : startText;

  return (
    <span
      className={`relative inline-block align-baseline tabular-nums whitespace-nowrap ${className}`}
    >
      <span
        aria-hidden="true"
        className="block invisible pointer-events-none select-none whitespace-nowrap"
      >
        {reserveText}
      </span>
      <span
        ref={spanRef}
        className="block absolute inset-0 whitespace-nowrap"
      >
        {hasStartedInitialRef.current ? targetText : startText}
      </span>
    </span>
  );
};

interface AnimatedPriceProps {
  amount: number;
  startFrom?: number;
  durationMs?: number;
  className?: string;
}

export const AnimatedPrice: React.FC<AnimatedPriceProps> = ({
  amount,
  startFrom = 10,
  durationMs = 1750,
  className = '',
}) => {
  return (
    <AnimatedNumber
      value={Math.round(Number.isFinite(amount) ? amount : 0)}
      startFrom={startFrom}
      durationMs={durationMs}
      prefix={'Rs.\u00A0'}
      useGrouping
      className={`whitespace-nowrap ${className}`}
    />
  );
};

