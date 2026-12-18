import React from 'react';

/**
 * FarmDex StatCard
 * Compact, honest metric card. No fabricated trends.
 *
 * Props: label, value, icon, hint, tone ('default' | 'brand' | 'warning' | 'danger' | 'success')
 */
const toneStyles = {
  default: 'bg-surface-muted text-ink-muted border-line',
  brand:   'bg-brand-50 text-brand-800 border-brand-200/80 dark:bg-brand-950/60 dark:text-brand-300 dark:border-brand-800/60',
  lime:    'bg-lime-50 text-lime-800 border-lime-300/80 dark:bg-lime-950/60 dark:text-lime-300 dark:border-lime-700/60',
  success: 'bg-success-soft text-success border-success-edge',
  warning: 'bg-warning-soft text-warning border-warning-edge',
  danger:  'bg-danger-soft text-danger border-danger-edge',
  info:    'bg-info-soft text-info border-info-edge',
};

export function StatCard({ label, value, icon, hint, trend, tone = 'default', className = '' }) {
  return (
    <div
      className={[
        'group bg-surface border border-line rounded-xl shadow-card p-4 sm:p-5 space-y-2.5 relative overflow-hidden',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted line-clamp-1">{label}</span>
        {icon && (
          <span
            className={[
              'w-9 h-9 rounded-lg border flex items-center justify-center [&>svg]:w-4.5 [&>svg]:h-4.5 shrink-0 transition-colors',
              toneStyles[tone] ?? toneStyles.default,
            ].join(' ')}
          >
            {icon}
          </span>
        )}
      </div>
      <div className="flex items-baseline justify-between gap-2 flex-wrap">
        <div className="text-xl sm:text-2xl font-bold text-ink tracking-tight tabular-nums font-heading">{value}</div>
        {trend && (
          <span
            className={[
              'inline-flex items-center gap-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-md border',
              trend.positive
                ? 'bg-success-soft text-success border-success-edge'
                : 'bg-danger-soft text-danger border-danger-edge',
            ].join(' ')}
          >
            {trend.value}
          </span>
        )}
      </div>
      {hint && <p className="text-xs text-ink-subtle leading-snug">{hint}</p>}
    </div>
  );
}
