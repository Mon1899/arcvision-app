'use client';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function LanguageToggle({ compact = false }) {
  const { lang, setLang } = useLanguage();
  return (
    <div style={{ display: 'flex', gap: 4, border: '1px solid var(--line)', borderRadius: 7, padding: 2 }}>
      <button
        onClick={() => setLang('en')}
        className="btn-sm"
        style={{ border: 'none', borderRadius: 5, padding: '4px 9px', fontSize: 11.5, fontWeight: 700, background: lang === 'en' ? 'var(--ink)' : 'transparent', color: lang === 'en' ? '#fff' : 'var(--ink-soft)' }}
      >EN</button>
      <button
        onClick={() => setLang('ar')}
        className="btn-sm"
        style={{ border: 'none', borderRadius: 5, padding: '4px 9px', fontSize: 11.5, fontWeight: 700, background: lang === 'ar' ? 'var(--ink)' : 'transparent', color: lang === 'ar' ? '#fff' : 'var(--ink-soft)' }}
      >AR</button>
    </div>
  );
}
