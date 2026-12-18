import React, { useEffect, useRef, useCallback } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './Button';

/**
 * FarmDex Modal
 *
 * Accessible, keyboard-operable dialog:
 *  - ESC closes
 *  - backdrop click closes
 *  - scroll lock while open
 *  - focus moves into panel on open, restored to trigger on close
 *  - aria-modal / role="dialog"
 *
 * Props:
 *  isOpen, onClose, title, subtitle, icon, size, footer, disableCloseOnBackdrop
 */
const sizes = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  size = 'md',
  footer,
  children,
  disableCloseOnBackdrop = false,
  className = '',
}) {
  const panelRef = useRef(null);
  const triggerRef = useRef(null);

  // Scroll lock + escape handler
  useEffect(() => {
    if (!isOpen) return;
    triggerRef.current = document.activeElement;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    };
    document.addEventListener('keydown', handleKey);

    // Move focus into the panel
    const t = setTimeout(() => {
      const first = panelRef.current?.querySelector(
        'input, textarea, select, button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      first?.focus();
    }, 10);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKey);
      clearTimeout(t);
      // Restore focus to the element that opened the modal
      setTimeout(() => triggerRef.current?.focus?.(), 0);
    };
  }, [isOpen, onClose]);

  const handleBackdrop = useCallback(
    (e) => {
      if (disableCloseOnBackdrop) return;
      if (e.target === e.currentTarget) onClose?.();
    },
    [disableCloseOnBackdrop, onClose]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-brand-950/60 backdrop-blur-[2px] fade-in"
      onMouseDown={handleBackdrop}
      role="presentation"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        className={[
          'relative w-full bg-surface text-ink border-t sm:border border-line rounded-t-2xl sm:rounded-xl shadow-modal',
          'flex flex-col max-h-[92dvh] sm:max-h-[90vh] overflow-hidden slide-up sm:scale-in',
          sizes[size] ?? sizes.md,
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {(title || icon) && (
          <header className="shrink-0 flex items-start justify-between gap-4 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-line bg-surface">
            <div className="flex items-start gap-3 min-w-0">
              {icon && (
                <span className="w-9 h-9 shrink-0 rounded-lg bg-brand-50 dark:bg-brand-950/70 text-brand-800 dark:text-lime-400 border border-brand-200/70 dark:border-brand-800 flex items-center justify-center [&>svg]:w-[18px] [&>svg]:h-[18px]">
                  {icon}
                </span>
              )}
              <div className="min-w-0">
                {title && <h2 className="text-base font-bold text-ink truncate font-heading">{title}</h2>}
                {subtitle && <p className="text-xs text-ink-muted mt-0.5 line-clamp-2">{subtitle}</p>}
              </div>
            </div>
            <IconButton
              variant="ghost"
              size="sm"
              onClick={onClose}
              aria-label="Close dialog"
              className="-mr-1 -mt-0.5 shrink-0"
            >
              <X className="w-4 h-4" />
            </IconButton>
          </header>
        )}

        <div className="px-4 sm:px-6 py-4 sm:py-5 overflow-y-auto flex-1">{children}</div>

        {footer && (
          <footer className="shrink-0 sticky bottom-0 z-10 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-line bg-surface-muted/90 backdrop-blur-sm pb-safe sm:pb-4">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}

/**
 * Confirmation dialog for destructive / important actions.
 * Replaces window.confirm() with an accessible, on-brand dialog.
 */
export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  loading = false,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 sm:flex-none inline-flex items-center justify-center h-10 sm:h-9 px-4 text-sm font-medium rounded-xl border border-line bg-surface text-ink hover:bg-surface-muted transition-colors cursor-pointer disabled:opacity-40"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={[
              'flex-1 sm:flex-none inline-flex items-center justify-center h-10 sm:h-9 px-4 text-sm font-medium rounded-xl text-white border border-transparent transition-colors cursor-pointer disabled:opacity-40',
              tone === 'danger' ? 'bg-danger hover:bg-red-700' : 'bg-brand-800 hover:bg-brand-900',
            ].join(' ')}
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              confirmLabel
            )}
          </button>
        </>
      }
    >
      <p className="text-sm text-ink-muted leading-relaxed">{message}</p>
    </Modal>
  );
}
