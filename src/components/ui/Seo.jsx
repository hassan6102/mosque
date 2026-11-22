import { useEffect } from 'react';
import { useSettings } from '../../context/SettingsContext';

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', content);
}

export default function Seo({ title, description }) {
  const { siteName } = useSettings();
  useEffect(() => {
    const full = title ? `${title} | ${siteName}` : siteName;
    document.title = full;
    const desc = (description || '').replace(/\s+/g, ' ').slice(0, 160);
    if (desc) { setMeta('name', 'description', desc); setMeta('property', 'og:description', desc); }
    setMeta('property', 'og:title', full);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:url', window.location.href);
    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = window.location.href;
  }, [title, description, siteName]);
  return null;
}
