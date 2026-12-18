import { useEffect, useState } from 'react';
import { X, Loader2, AlertTriangle } from 'lucide-react';

export function AdminCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`glass rounded-2xl p-5 ${className}`}>{children}</div>;
}

export function AdminInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { className = '', ...rest } = props;
  return (
    <input
      {...rest}
      className={`w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm font-500 outline-none transition-all focus:border-brand-400 focus:ring-4 focus:ring-brand-100 dark:bg-white/10 dark:border-white/10 dark:text-white ${className}`}
    />
  );
}

export function AdminSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const { className = '', children, ...rest } = props;
  return (
    <select
      {...rest}
      className={`w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm font-500 outline-none transition-all focus:border-brand-400 dark:bg-white/10 dark:border-white/10 dark:text-white ${className}`}
    >
      {children}
    </select>
  );
}

export function AdminLabel({ children }: { children: React.ReactNode }) {
  return <label className="block text-[11px] uppercase tracking-[0.14em] font-800 text-ink-500 dark:text-ink-300 mb-1.5">{children}</label>;
}

export function PrimaryBtn({
  children, onClick, disabled, tone = 'brand', type = 'button',
}: {
  children: React.ReactNode; onClick?: () => void; disabled?: boolean;
  tone?: 'brand' | 'danger' | 'neutral'; type?: 'button' | 'submit';
}) {
  const tones = {
    brand: 'bg-brand-600 text-white hover:bg-brand-700',
    danger: 'bg-rose-600 text-white hover:bg-rose-700',
    neutral: 'bg-ink-900 text-white hover:bg-ink-800',
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-800 transition-colors disabled:opacity-40 ${tones[tone]}`}
    >
      {children}
    </button>
  );
}

export function GhostBtn({
  children, onClick, disabled, title,
}: { children: React.ReactNode; onClick?: () => void; disabled?: boolean; title?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 dark:border-white/10 px-2.5 py-1.5 text-xs font-700 text-ink-600 dark:text-ink-200 hover:bg-ink-50 dark:hover:bg-white/10 transition-colors disabled:opacity-40"
    >
      {children}
    </button>
  );
}

export function Modal({
  title, onClose, children, wide,
}: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-md animate-fade-in" onClick={onClose} />
      <div className={`relative glass-strong w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'} sm:rounded-2xl rounded-t-2xl max-h-[92vh] flex flex-col animate-scale-in overflow-hidden`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-ink-100 dark:border-white/10">
          <h3 className="font-display font-700 text-base">{title}</h3>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-ink-100 dark:hover:bg-white/10 text-ink-500"><X className="w-4.5 h-4.5 w-5 h-5" /></button>
        </div>
        <div className="p-5 overflow-y-auto scrollbar-thin">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title, message, confirmLabel, onConfirm, onClose, danger = true,
}: {
  title: string; message: string; confirmLabel: string;
  onConfirm: () => void; onClose: () => void; danger?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose}>
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${danger ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/15' : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15'}`}>
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-ink-600 dark:text-ink-200 leading-relaxed">{message}</p>
      </div>
      <div className="flex justify-end gap-2 mt-6">
        <GhostBtn onClick={onClose}>Cancel</GhostBtn>
        <PrimaryBtn
          tone={danger ? 'danger' : 'brand'}
          disabled={busy}
          onClick={() => { setBusy(true); onConfirm(); }}
        >
          {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} {confirmLabel}
        </PrimaryBtn>
      </div>
    </Modal>
  );
}

export function EmptyState({ icon: Icon, title, hint }: { icon: typeof AlertTriangle; title: string; hint?: string }) {
  return (
    <div className="glass rounded-2xl p-10 text-center">
      <div className="w-12 h-12 rounded-2xl bg-ink-100 dark:bg-white/10 grid place-items-center mx-auto mb-3">
        <Icon className="w-5 h-5 text-ink-400" />
      </div>
      <p className="font-display font-700 text-sm">{title}</p>
      {hint && <p className="text-xs text-ink-400 mt-1">{hint}</p>}
    </div>
  );
}

export function Spinner() {
  return <div className="grid place-items-center py-16"><Loader2 className="w-6 h-6 text-brand-500 animate-spin" /></div>;
}

export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(t);
  }, []);
  return now;
}
