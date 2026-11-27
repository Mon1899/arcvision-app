'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import LanguageToggle from '@/components/LanguageToggle';

export default function ClientGatePage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [code, setCode] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    router.push(`/c/${encodeURIComponent(clean)}`);
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}><LanguageToggle /></div>
        <img src="/logo.png" alt="Arc Vision Design & Construction" />
        <h2>{t('projectSummary')}</h2>
        <p>{t('enterCodePrompt')}</p>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <input className="code-input" placeholder="ABC-123" value={code} onChange={e => setCode(e.target.value)} maxLength={8} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} type="submit">{t('viewSummary')}</button>
        </form>
      </div>
    </div>
  );
}
