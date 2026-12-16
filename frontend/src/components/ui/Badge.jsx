import React from 'react';
import { useTranslation } from 'react-i18next';

/**
 * FarmDex Badge + StatusBadge
 *
 * Badge:        generic coloured tag
 * StatusBadge:  maps domain status strings to semantic colours
 */

const colourMap = {
  default: 'bg-surface-sunken text-ink-muted border-line',
  brand:   'bg-brand-50 text-brand-800 border-brand-200 dark:bg-brand-950/50 dark:text-brand-300 dark:border-brand-800/60',
  lime:    'bg-lime-50 text-lime-800 border-lime-300/80 dark:bg-lime-950/50 dark:text-lime-300 dark:border-lime-700/60',
  success: 'bg-success-soft text-success border-success-edge',
  warning: 'bg-warning-soft text-warning border-warning-edge',
  danger:  'bg-danger-soft text-danger border-danger-edge',
  info:    'bg-info-soft text-info border-info-edge',
  purple:  'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/60',
};

export function Badge({ colour = 'default', size = 'md', dot = false, icon, children, className = '' }) {
  const padding = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 font-medium rounded-full border whitespace-nowrap shadow-[0_1px_2px_rgba(0,0,0,0.02)]',
        padding,
        colourMap[colour] ?? colourMap.default,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0 animate-pulse" />}
      {icon && <span className="shrink-0 [&>svg]:w-3.5 [&>svg]:h-3.5">{icon}</span>}
      {children}
    </span>
  );
}

/** Maps a domain status string to a colour slug and translation key. */
const offerStatusMap = {
  PENDING:   { colour: 'warning', key: 'status.pending',   label: 'Pending' },
  COUNTERED: { colour: 'purple',  key: 'status.countered', label: 'Countered' },
  ACCEPTED:  { colour: 'success', key: 'status.accepted',  label: 'Accepted' },
  REJECTED:  { colour: 'danger',  key: 'status.rejected',  label: 'Declined' },
  CANCELLED: { colour: 'default', key: 'status.cancelled', label: 'Cancelled' },
};

const orderStatusMap = {
  CONFIRMED:        { colour: 'success', key: 'status.confirmed',      label: 'Confirmed' },
  PENDING:          { colour: 'warning', key: 'status.pending',        label: 'Pending' },
  SHIPPED:          { colour: 'info',    key: 'status.shipped',        label: 'Dispatched' },
  DISPATCHED:       { colour: 'info',    key: 'status.dispatched',     label: 'Dispatched' },
  IN_TRANSIT:       { colour: 'purple',  key: 'status.inTransit',      label: 'In Transit' },
  OUT_FOR_DELIVERY: { colour: 'warning', key: 'status.outForDelivery', label: 'Out for Delivery' },
  DELIVERED:        { colour: 'success', key: 'status.delivered',      label: 'Delivered' },
  CANCELLED:        { colour: 'danger',  key: 'status.cancelled',      label: 'Cancelled' },
};

const paymentStatusMap = {
  SUCCESS: { colour: 'success', key: 'status.paid',   label: 'Paid' },
  PENDING: { colour: 'warning', key: 'status.unpaid', label: 'Unpaid' },
  FAILED:  { colour: 'danger',  key: 'status.failed', label: 'Failed' },
};

const listingStatusMap = {
  ACTIVE:   { colour: 'success', key: 'status.active',   label: 'Active' },
  INACTIVE: { colour: 'default', key: 'status.inactive', label: 'Inactive' },
  SOLD_OUT: { colour: 'warning', key: 'status.soldOut',  label: 'Sold Out' },
  ARCHIVED: { colour: 'danger',  key: 'status.archived', label: 'Archived' },
};

export function StatusBadge({ type = 'offer', status = '', size = 'md', className = '' }) {
  const { t } = useTranslation();
  const map =
    type === 'offer'   ? offerStatusMap :
    type === 'order'   ? orderStatusMap :
    type === 'payment' ? paymentStatusMap :
    type === 'listing' ? listingStatusMap :
    {};

  const resolved = map[status?.toUpperCase()];
  const colour = resolved?.colour ?? 'default';
  const label  = resolved ? t(resolved.key, resolved.label) : status;

  return <Badge colour={colour} size={size} className={className}>{label}</Badge>;
}
