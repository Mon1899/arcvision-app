'use client';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import LanguageToggle from '@/components/LanguageToggle';

export default function ClientCodeNotFound() {
  const { t } = useLanguage();
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}><LanguageToggle /></div>
        <img src="/logo.png" alt="Arc Vision Design & Construction" />
        <h2>{t('codeNotFound')}</h2>
        <p>{t('codeNotFoundMsg')}</p>
        <a className="btn btn-ghost" style={{ justifyContent: 'center' }} href="/c">{t('tryAnotherCode')}</a>
      </div>
    </div>
  );
}
