import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import { useEffect } from 'react';
import Button from './Button.jsx';
import Card from './Card.jsx';

const TONE_META = {
  danger: {
    icon: ShieldAlert,
    iconBox: 'bg-[var(--loss-bg)] border-[var(--loss-border)] text-[var(--loss)]',
    buttonVariant: 'danger',
  },
  warning: {
    icon: AlertTriangle,
    iconBox: 'bg-[var(--brand-gold-soft)] border-[var(--brand-gold-border)] text-[var(--brand-gold)]',
    buttonVariant: 'gold',
  },
  success: {
    icon: CheckCircle2,
    iconBox: 'bg-[var(--gain-bg)] border-[var(--gain-border)] text-[var(--gain)]',
    buttonVariant: 'gain',
  },
  info: {
    icon: Info,
    iconBox: 'bg-[var(--brand-secondary-soft)] border-blue-200/80 text-[var(--brand-secondary)]',
    buttonVariant: 'blue',
  },
};

export default function ConfirmModal({
  open,
  title,
  description,
  details = [],
  tone = 'warning',
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open || loading) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onCancel?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, loading, onCancel]);

  const meta = TONE_META[tone] || TONE_META.warning;
  const Icon = meta.icon;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            if (!loading) onCancel?.();
          }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md"
          >
            <Card className="p-6 relative shadow-2xl">
              <button
                type="button"
                disabled={loading}
                onClick={() => onCancel?.()}
                aria-label="Fermer"
                className="absolute right-4 top-4 rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>

              <div className="flex items-start gap-3.5 pr-6">
                <div
                  className={`h-11 w-11 shrink-0 rounded-2xl border flex items-center justify-center ${meta.iconBox}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="confirm-modal-title"
                    className="font-display text-lg font-bold text-[var(--text-primary)] leading-snug"
                  >
                    {title}
                  </h3>
                  {description && (
                    <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                      {description}
                    </p>
                  )}
                </div>
              </div>

              {Array.isArray(details) && details.length > 0 && (
                <dl className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 divide-y divide-[var(--border-subtle)] text-xs">
                  {details.map((row) => (
                    <div
                      key={row.label}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <dt className="text-[var(--text-secondary)] font-medium shrink-0">
                        {row.label}
                      </dt>
                      <dd className="text-[var(--text-primary)] font-bold text-right break-words tabular-nums">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={loading}
                  onClick={() => onCancel?.()}
                >
                  {cancelLabel}
                </Button>
                <Button
                  variant={meta.buttonVariant}
                  size="sm"
                  loading={loading}
                  onClick={() => onConfirm?.()}
                >
                  {confirmLabel}
                </Button>
              </div>
            </Card>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
