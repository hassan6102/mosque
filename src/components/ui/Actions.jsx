import { useState } from 'react';
import { Copy, Check, Share2, Printer } from 'lucide-react';
import { copyText } from '../../lib/utils';
import { useToast } from '../../context/ToastContext';

export function CopyButton({ text, label = 'نسخ', small = true, className = '' }) {
  const [done, setDone] = useState(false);
  const toast = useToast();
  const onClick = async () => {
    const ok = await copyText(text);
    if (ok) { setDone(true); toast.success('تم النسخ'); setTimeout(() => setDone(false), 1800); }
    else toast.error('تعذر النسخ. انسخ الرقم يدويًا.');
  };
  return (
    <button type="button" onClick={onClick} className={`btn-outline ${small ? 'btn-sm' : ''} ${className}`} aria-label={`${label}: ${text}`}>
      {done ? <Check size={15} /> : <Copy size={15} />} {done ? 'تم النسخ' : label}
    </button>
  );
}

export function ShareButton({ title, text }) {
  const toast = useToast();
  const onClick = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title, text, url }); return; } catch { /* المستخدم ألغى المشاركة */ }
    }
    (await copyText(url)) ? toast.success('تم نسخ رابط الصفحة') : toast.error('تعذر نسخ الرابط');
  };
  return <button type="button" onClick={onClick} className="btn-outline btn-sm no-print"><Share2 size={15} /> مشاركة</button>;
}

export function PrintButton() {
  return <button type="button" onClick={() => window.print()} className="btn-outline btn-sm no-print"><Printer size={15} /> طباعة</button>;
}
