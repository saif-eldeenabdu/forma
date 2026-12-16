import { memo, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SKELETON_CROSSFADE } from '../lib/motion';

/**
 * Crossfades cleanly from a Matte Basalt structural skeleton to hydrated content
 * once initial Firebase RTDB onValue hydration completes. Never re-triggers on
 * subsequent live updates or 1-second timer ticks.
 */
export function HydrationCrossfade({
  hydrated,
  skeleton,
  children,
  className = '',
}: {
  hydrated: boolean;
  skeleton: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      {!hydrated ? (
        <motion.div
          key="rtdb-skeleton"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={SKELETON_CROSSFADE}
          className={className}
          aria-busy="true"
          aria-label="Synchronizing sovereign terminal telemetry"
        >
          {skeleton}
        </motion.div>
      ) : (
        <motion.div
          key="rtdb-hydrated"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={SKELETON_CROSSFADE}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** TERMINAL: 5 top macro scoreboard cards skeleton */
export const MacroBarSkeleton = memo(function MacroBarSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="border border-[#26302B] bg-[#161C19]">
          <div className="border-b border-[#26302B] px-3 py-2">
            <div className="skeleton-block h-3 w-36" />
          </div>
          <div className="space-y-3 p-3">
            <div className="flex items-end justify-between gap-2">
              <div className="skeleton-block h-11 w-28" />
              <div className="skeleton-block h-4 w-24" />
            </div>
            <div className="skeleton-block h-1.5 w-full" />
            <div className="skeleton-block h-3 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
});

/** TERMINAL: Currency War Matrix rows skeleton */
export const CurrencyMatrixSkeleton = memo(function CurrencyMatrixSkeleton() {
  return (
    <div className="divide-y divide-[#26302B]/60">
      {Array.from({ length: 11 }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 px-3 py-2.5">
          <div className="flex items-center gap-3">
            <div className="skeleton-block h-4 w-4" />
            <div className="skeleton-block h-4 w-12" />
            <div className="skeleton-block h-3.5 w-28 hidden sm:block" />
            <div className="skeleton-block h-3.5 w-12" />
          </div>
          <div className="flex items-center gap-4">
            <div className="skeleton-block h-4 w-16" />
            <div className="skeleton-block h-4 w-14" />
            <div className="skeleton-block h-5 w-20 hidden sm:block" />
          </div>
        </div>
      ))}
    </div>
  );
});

/** EXCHANGE: Chart container skeleton */
export const ExchangeChartSkeleton = memo(function ExchangeChartSkeleton() {
  return (
    <div className="panel p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#26302B] pb-3">
        <div className="space-y-2">
          <div className="skeleton-block h-3 w-40" />
          <div className="flex items-baseline gap-3">
            <div className="skeleton-block h-8 w-32" />
            <div className="skeleton-block h-4 w-16" />
          </div>
        </div>
        <div className="skeleton-block h-5 w-24" />
      </div>
      <div className="skeleton-block h-[240px] sm:h-[320px] w-full" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-[#26302B] pt-3">
        <div className="skeleton-block h-3.5 w-28" />
        <div className="skeleton-block h-3.5 w-28 sm:mx-auto" />
        <div className="skeleton-block h-3.5 w-28 sm:ml-auto" />
      </div>
    </div>
  );
});

/** EXCHANGE: Portfolio summary skeleton */
export const ExchangePortfolioSkeleton = memo(function ExchangePortfolioSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-[#26302B] pb-3">
        <div className="space-y-1.5">
          <div className="skeleton-block h-4 w-28" />
          <div className="skeleton-block h-3 w-20" />
        </div>
        <div className="space-y-1.5">
          <div className="skeleton-block h-3 w-20 ml-auto" />
          <div className="skeleton-block h-5 w-28" />
        </div>
      </div>
      <div className="border border-[#26302B] bg-[#0A0D0C] p-3 flex items-center justify-between">
        <div className="space-y-1.5">
          <div className="skeleton-block h-3 w-32" />
          <div className="skeleton-block h-7 w-36" />
        </div>
        <div className="space-y-1.5">
          <div className="skeleton-block h-3 w-16 ml-auto" />
          <div className="skeleton-block h-4 w-24" />
        </div>
      </div>
      <div className="space-y-1.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="skeleton-block h-10 w-full" />
        ))}
      </div>
    </div>
  );
});

/** DOSSIERS: Card grid skeleton */
export const DossiersGridSkeleton = memo(function DossiersGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="border border-[#26302B] bg-[#161C19] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="skeleton-block h-3.5 w-10" />
            <div className="skeleton-block h-4 w-20" />
          </div>
          <div className="skeleton-block h-7 w-40" />
          <div className="skeleton-block h-8 w-full" />
          <div className="border-t border-[#26302B] pt-2 space-y-1.5">
            <div className="skeleton-block h-2.5 w-24" />
            <div className="skeleton-block h-7 w-full" />
          </div>
          <div className="grid grid-cols-2 gap-2 border-t border-[#26302B] pt-3">
            <div className="skeleton-block h-6 w-20" />
            <div className="skeleton-block h-6 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
});

/** COMMS: Message list skeleton */
export const CommsFeedSkeleton = memo(function CommsFeedSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => {
        const alignRight = i % 2 === 1;
        return (
          <div key={i} className={`flex flex-col ${alignRight ? 'items-end' : 'items-start'}`}>
            <div className="w-3/4 max-w-md border border-[#26302B] bg-[#161C19] p-3 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="skeleton-block h-3 w-24" />
                <div className="skeleton-block h-3 w-14" />
              </div>
              <div className="skeleton-block h-4 w-full" />
              <div className="skeleton-block h-4 w-2/3" />
            </div>
          </div>
        );
      })}
    </div>
  );
});
