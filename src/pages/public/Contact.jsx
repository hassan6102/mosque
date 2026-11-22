import { Phone, MessageCircle, Mail, MapPin, ExternalLink } from 'lucide-react';
import Seo from '../../components/ui/Seo';
import { PageHeader } from '../../components/public/Cards';
import { EmptyState } from '../../components/ui/Feedback';
import { useSettings } from '../../context/SettingsContext';
import { whatsappLink, safeUrl } from '../../lib/utils';

export default function Contact() {
  const { contact: c } = useSettings();
  const wa = whatsappLink(c.whatsapp);
  const maps = safeUrl(c.mapsUrl);
  const socials = (c.socials || []).filter((s) => safeUrl(s.url));
  const empty = !(c.phones || []).length && !wa && !c.email && !c.address && !maps && !socials.length;
  return (
    <>
      <Seo title="تواصل معنا" description="أرقام الهاتف والعنوان وروابط التواصل." />
      <PageHeader title="تواصل معنا" />
      <div className="container-page max-w-3xl py-10">
        {empty ? <EmptyState title="لم تُضف بيانات التواصل بعد" /> : (
          <div className="grid gap-4 sm:grid-cols-2">
            {(c.phones || []).length > 0 && (
              <section className="card p-5"><h2 className="mb-3 flex items-center gap-2 text-base"><Phone size={18} className="text-gold-dark" /> أرقام الهاتف</h2>
                {c.phones.map((p) => <p key={p}><a dir="ltr" className="font-semibold hover:text-gold-dark" href={`tel:${p}`}>{p}</a></p>)}</section>
            )}
            {wa && <section className="card p-5"><h2 className="mb-3 flex items-center gap-2 text-base"><MessageCircle size={18} className="text-gold-dark" /> واتساب</h2>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-primary btn-sm">مراسلة عبر واتساب</a></section>}
            {c.email && <section className="card p-5"><h2 className="mb-3 flex items-center gap-2 text-base"><Mail size={18} className="text-gold-dark" /> البريد الإلكتروني</h2>
              <a dir="ltr" className="font-semibold hover:text-gold-dark" href={`mailto:${c.email}`}>{c.email}</a></section>}
            {(c.address || maps) && <section className="card p-5"><h2 className="mb-3 flex items-center gap-2 text-base"><MapPin size={18} className="text-gold-dark" /> العنوان</h2>
              {c.address && <p className="leading-7">{c.address}</p>}
              {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm mt-3">الموقع على Google Maps</a>}</section>}
            {socials.length > 0 && <section className="card p-5 sm:col-span-2"><h2 className="mb-3 text-base">روابط التواصل الاجتماعي</h2>
              <div className="flex flex-wrap gap-2">{socials.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm">{s.label || 'رابط'} <ExternalLink size={13} /></a>)}</div></section>}
          </div>
        )}
      </div>
    </>
  );
}
