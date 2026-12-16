import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { SHARP_EASE, SWITCH_SPRING } from '../lib/motion';

/* ============================================================================
 * 1. HOLD TO CONFIRM BUTTON (High-Stakes & Destructive Actions)
 * ============================================================================ */

export interface HoldToConfirmButtonProps {
  onConfirm: () => void | Promise<void>;
  /** 850ms for Chair crisis/destructive actions; 650ms for delegate high-stakes actions */
  holdMs?: number;
  tone?: 'crimson' | 'gold' | 'emerald';
  hint?: string;
  showHint?: boolean;
  disabled?: boolean;
  className?: string;
  title?: string;
  ariaLabel?: string;
  children: ReactNode;
}

export const HoldToConfirmButton = memo(function HoldToConfirmButton({
  onConfirm,
  holdMs = 850,
  tone = 'crimson',
  hint = 'HOLD',
  showHint = true,
  disabled = false,
  className = '',
  title,
  ariaLabel,
  children,
}: HoldToConfirmButtonProps) {
  const prefersReduced = useReducedMotion();
  const [holding, setHolding] = useState(false);
  const [confirmedPulse, setConfirmedPulse] = useState(false);

  const fillRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startRef = useRef<number>(0);
  const activeRef = useRef<boolean>(false);
  const firedRef = useRef<boolean>(false);
  const onConfirmRef = useRef(onConfirm);
  onConfirmRef.current = onConfirm;

  const cancelRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const resetFillVisual = useCallback(() => {
    const el = fillRef.current;
    if (!el) return;
    if (prefersReduced) {
      el.style.opacity = '0';
      el.style.transform = 'scaleX(0)';
      return;
    }
    el.style.transition = 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease';
    el.style.transform = 'scaleX(0)';
    el.style.opacity = '0';
  }, [prefersReduced]);

  const abortHold = useCallback(() => {
    cancelRaf();
    const wasActive = activeRef.current;
    const wasFired = firedRef.current;
    activeRef.current = false;
    firedRef.current = false;
    setHolding(false);
    if (wasActive && !wasFired) {
      resetFillVisual();
    }
  }, [cancelRaf, resetFillVisual]);

  const startHold = useCallback(() => {
    if (disabled || activeRef.current) return;
    activeRef.current = true;
    firedRef.current = false;
    startRef.current = performance.now();
    setHolding(true);

    const el = fillRef.current;
    if (el) {
      el.style.transition = 'none';
      el.style.opacity = '1';
      el.style.transform = prefersReduced ? 'scaleX(1)' : 'scaleX(0)';
    }

    const step = (now: number) => {
      if (!activeRef.current) return;
      const elapsed = now - startRef.current;
      const ratio = Math.min(1, elapsed / holdMs);
      const fillEl = fillRef.current;
      if (fillEl && !prefersReduced) {
        fillEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }

      if (ratio >= 1 && !firedRef.current) {
        firedRef.current = true;
        activeRef.current = false;
        setHolding(false);
        setConfirmedPulse(true);
        if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
        pulseTimerRef.current = setTimeout(() => {
          setConfirmedPulse(false);
        }, 550);

        if (fillEl) {
          fillEl.style.transition = 'opacity 220ms cubic-bezier(0.22, 1, 0.36, 1)';
          fillEl.style.opacity = '0';
        }
        void onConfirmRef.current();
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  }, [disabled, holdMs, prefersReduced]);

  useEffect(() => {
    if (disabled && activeRef.current) {
      abortHold();
    }
  }, [disabled, abortHold]);

  useEffect(() => {
    return () => {
      cancelRaf();
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    };
  }, [cancelRaf]);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    startHold();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (e.repeat) return;
      startHold();
    }
  };

  const handleKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      abortHold();
    }
  };

  const handleContextMenu = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
  };

  const fillColor =
    tone === 'gold'
      ? 'bg-[#D4AF37]/30 border-r border-[#D4AF37]'
      : tone === 'emerald'
      ? 'bg-[#10B981]/30 border-r border-[#10B981]'
      : 'bg-[#E11D48]/30 border-r border-[#E11D48]';

  const pulseBorderColor =
    tone === 'gold'
      ? 'border-[#D4AF37]'
      : tone === 'emerald'
      ? 'border-[#10B981]'
      : 'border-[#E11D48]';

  return (
    <button
      type="button"
      disabled={disabled}
      title={title ?? (disabled ? undefined : `Press and hold (${(holdMs / 1000).toFixed(2)}s) to confirm`)}
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onPointerUp={abortHold}
      onPointerLeave={abortHold}
      onPointerCancel={abortHold}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={abortHold}
      onContextMenu={handleContextMenu}
      style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
      className={`relative overflow-hidden select-none touch-none transition-transform duration-150 ${
        holding ? 'scale-[0.985]' : 'scale-100'
      } ${className}`}
    >
      {/* GPU-composited scaleX sweep progress fill */}
      <span
        ref={fillRef}
        aria-hidden="true"
        style={{ transform: 'scaleX(0)', opacity: 0 }}
        className={`pointer-events-none absolute inset-0 origin-left will-change-transform ${fillColor}`}
      />

      {/* Crisp completion border flash (opacity-only) */}
      <AnimatePresence>
        {confirmedPulse && (
          <motion.span
            key="confirm-pulse"
            aria-hidden="true"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.48, ease: SHARP_EASE }}
            className={`pointer-events-none absolute inset-0 border-2 ${pulseBorderColor}`}
          />
        )}
      </AnimatePresence>

      <span className="relative z-10 inline-flex flex-wrap items-center justify-center gap-1.5">
        {children}
        {showHint && !disabled && (
          <span className="border border-current/35 bg-[#0A0D0C]/55 px-1.5 py-0.2 font-mono text-[9px] font-bold uppercase tracking-wider opacity-90">
            {confirmedPulse ? '✓ CONFIRMED' : holding ? 'HOLD…' : hint}
          </span>
        )}
      </span>
    </button>
  );
});

/* ============================================================================
 * 2. BUTTON TO PROGRESS (Async Firebase Writes & Form Submissions)
 * ============================================================================ */

export type ActionStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseActionFeedbackOptions {
  successMs?: number;
  errorMs?: number;
  minLoadingMs?: number;
}

export function useActionFeedback(options?: UseActionFeedbackOptions) {
  const successMs = options?.successMs ?? 1200;
  const errorMs = options?.errorMs ?? 1400;
  const minLoadingMs = options?.minLoadingMs ?? 180;

  const [status, setStatus] = useState<ActionStatus>('idle');
  const statusRef = useRef<ActionStatus>('idle');
  const mountedRef = useRef<boolean>(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const updateStatus = useCallback((next: ActionStatus) => {
    statusRef.current = next;
    if (mountedRef.current) {
      setStatus(next);
    }
  }, []);

  const reset = useCallback(() => {
    clearTimer();
    updateStatus('idle');
  }, [clearTimer, updateStatus]);

  const setError = useCallback(() => {
    clearTimer();
    updateStatus('error');
    timerRef.current = setTimeout(() => {
      updateStatus('idle');
    }, errorMs);
  }, [clearTimer, errorMs, updateStatus]);

  const trigger = useCallback(
    async (fn: () => boolean | void | Promise<boolean | void>): Promise<boolean> => {
      if (statusRef.current === 'loading') return false;
      clearTimer();
      updateStatus('loading');
      const t0 = performance.now();

      let ok = true;
      try {
        const res = await fn();
        if (res === false) ok = false;
      } catch {
        ok = false;
      }

      const elapsed = performance.now() - t0;
      const targetWait = ok ? minLoadingMs : Math.min(90, minLoadingMs);
      if (elapsed < targetWait) {
        await new Promise((r) => setTimeout(r, targetWait - elapsed));
      }

      if (!mountedRef.current) return ok;

      if (ok) {
        updateStatus('success');
        timerRef.current = setTimeout(() => {
          updateStatus('idle');
        }, successMs);
      } else {
        updateStatus('error');
        timerRef.current = setTimeout(() => {
          updateStatus('idle');
        }, errorMs);
      }
      return ok;
    },
    [clearTimer, errorMs, minLoadingMs, successMs, updateStatus],
  );

  return {
    status,
    isBusy: status === 'loading',
    trigger,
    setError,
    reset,
  };
}

export interface AsyncActionButtonProps {
  /** External status when driven by a parent <form onSubmit> via useActionFeedback */
  status?: ActionStatus;
  /** Direct click handler when self-managed */
  onAction?: () => boolean | void | Promise<boolean | void>;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
  loadingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  title?: string;
  ariaLabel?: string;
  children: ReactNode;
}

export const AsyncActionButton = memo(function AsyncActionButton({
  status: externalStatus,
  onAction,
  type = 'button',
  disabled = false,
  className = '',
  loadingLabel = 'EXECUTING…',
  successLabel = '✓ EXECUTED',
  errorLabel = '✕ FAILED',
  title,
  ariaLabel,
  children,
}: AsyncActionButtonProps) {
  const internal = useActionFeedback();
  const activeStatus = externalStatus ?? internal.status;
  const isLoading = activeStatus === 'loading';

  const handleClick = () => {
    if (disabled || isLoading || !onAction) return;
    void internal.trigger(onAction);
  };

  const feedbackClasses =
    activeStatus === 'success'
      ? '!border-[#10B981] !bg-[#10B981]/15 !text-[#10B981]'
      : activeStatus === 'error'
      ? '!border-[#E11D48] !bg-[#E11D48]/15 !text-[#E11D48]'
      : '';

  return (
    <motion.button
      type={type}
      disabled={disabled || isLoading}
      title={title}
      aria-label={ariaLabel}
      aria-busy={isLoading}
      onClick={onAction ? handleClick : undefined}
      animate={activeStatus === 'error' ? { x: [0, -4, 4, -3, 3, 0] } : { x: 0 }}
      transition={{ duration: 0.26, ease: 'easeInOut' }}
      className={`relative overflow-hidden ${className} ${feedbackClasses}`}
    >
      <span className="inline-grid place-items-center w-full">
        {/* Invisible ghost preserves exact idle button dimensions (zero layout shift) */}
        <span
          aria-hidden="true"
          className="invisible col-start-1 row-start-1 inline-flex items-center justify-center gap-2 pointer-events-none select-none"
        >
          {children}
        </span>

        <AnimatePresence mode="wait" initial={false}>
          {activeStatus === 'loading' ? (
            <motion.span
              key="loading"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14, ease: SHARP_EASE }}
              className="col-start-1 row-start-1 inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span
                aria-hidden="true"
                className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border-2 border-current border-t-transparent animate-spin"
              />
              <span>{loadingLabel}</span>
            </motion.span>
          ) : activeStatus === 'success' ? (
            <motion.span
              key="success"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14, ease: SHARP_EASE }}
              className="col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-bold"
            >
              <Check size={13} className="shrink-0" />
              <span>{successLabel}</span>
            </motion.span>
          ) : activeStatus === 'error' ? (
            <motion.span
              key="error"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14, ease: SHARP_EASE }}
              className="col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-bold"
            >
              <X size={13} className="shrink-0" />
              <span>{errorLabel}</span>
            </motion.span>
          ) : (
            <motion.span
              key="idle"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14, ease: SHARP_EASE }}
              className="col-start-1 row-start-1 inline-flex items-center justify-center gap-2"
            >
              {children}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </motion.button>
  );
});

/* ============================================================================
 * 4. TERMINAL TOGGLE (Restrained Mechanical Binary Switch with Squash)
 * ============================================================================ */

export interface TerminalToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  tone?: 'gold' | 'emerald' | 'crimson';
  offLabel?: string;
  onLabel?: string;
  disabled?: boolean;
  ariaLabel: string;
  className?: string;
}

export const TerminalToggle = memo(function TerminalToggle({
  checked,
  onChange,
  tone = 'gold',
  offLabel,
  onLabel,
  disabled = false,
  ariaLabel,
  className = '',
}: TerminalToggleProps) {
  const [pressed, setPressed] = useState(false);

  const trackActiveClass =
    tone === 'emerald'
      ? 'border-[#10B981]/70 bg-[#10B981]/15'
      : tone === 'crimson'
      ? 'border-[#E11D48]/70 bg-[#E11D48]/15'
      : 'border-[#D4AF37]/70 bg-[#D4AF37]/15';

  const thumbActiveClass =
    tone === 'emerald'
      ? 'bg-[#10B981] border-[#10B981]'
      : tone === 'crimson'
      ? 'bg-[#E11D48] border-[#E11D48]'
      : 'bg-[#D4AF37] border-[#D4AF37]';

  const activeTextClass =
    tone === 'emerald'
      ? 'text-[#10B981]'
      : tone === 'crimson'
      ? 'text-[#E11D48]'
      : 'text-[#D4AF37]';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      onPointerDown={() => !disabled && setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onKeyDown={(e) => {
        if (!disabled && (e.key === ' ' || e.key === 'Enter')) setPressed(true);
      }}
      onKeyUp={() => setPressed(false)}
      onBlur={() => setPressed(false)}
      className={`group inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-2.5 border border-[#26302B] bg-[#111614] px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider select-none transition-colors hover:border-[#D4AF37]/60 disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
    >
      {offLabel && (
        <span className={`transition-colors ${!checked ? 'font-bold text-ivory' : 'text-sage'}`}>
          {offLabel}
        </span>
      )}

      {/* Flat #161C19 track with 1px #26302B border */}
      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center border p-[3px] transition-colors duration-150 ${
          checked ? trackActiveClass : 'border-[#26302B] bg-[#161C19]'
        }`}
      >
        {/* GPU-only thumb translation + restrained mechanical squash */}
        <motion.span
          animate={{
            x: checked ? 20 : 0,
            scaleX: pressed ? 1.16 : 1,
            scaleY: pressed ? 0.92 : 1,
          }}
          transition={SWITCH_SPRING}
          className={`block h-4 w-4 border will-change-transform ${
            checked ? thumbActiveClass : 'border-[#8E9B94]/60 bg-[#8E9B94]'
          }`}
        />
      </span>

      {onLabel && (
        <span className={`transition-colors ${checked ? `font-bold ${activeTextClass}` : 'text-sage'}`}>
          {onLabel}
        </span>
      )}
    </button>
  );
});
