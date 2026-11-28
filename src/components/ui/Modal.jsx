import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export function Modal({ open, onClose, title, children, wide = false, footer }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose; // نحتفظ بآخر دالة إغلاق دون إعادة تشغيل الـ effect

  // مهم: يعتمد على open فقط. لو اعتمد على onClose (دالة جديدة كل رسم) لانتقل التركيز
  // إلى النافذة مع كل حرف يُكتب فيُغلق كيبورد الموبايل.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && closeRef.current?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={`animate-pop flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg">{title}</h2>
          <button onClick={onClose} className="btn-ghost btn-sm" aria-label="إغلاق"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-ivory/60 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

const ConfirmCtx = createContext(null);
export const useConfirm = () => useContext(ConfirmCtx);

/** تأكيد قبل العمليات الحساسة: const ok = await confirm({title, message, danger}) */
export function ConfirmProvider({ children }) {
  const [st, setSt] = useState(null);
  const confirm = useCallback((opts) => new Promise((resolve) => setSt({ ...opts, resolve })), []);
  const close = (v) => { st?.resolve(v); setSt(null); };
  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      <Modal
        open={!!st}
        onClose={() => close(false)}
        title={st?.title || 'تأكيد'}
        footer={
          <>
            <button className="btn-ghost" onClick={() => close(false)}>إلغاء</button>
            <button className={st?.danger === false ? 'btn-primary' : 'btn-danger'} onClick={() => close(true)}>{st?.confirmText || 'تأكيد'}</button>
          </>
        }
      >
        <p className="leading-7 text-ink">{st?.message}</p>
      </Modal>
    </ConfirmCtx.Provider>
  );
}
