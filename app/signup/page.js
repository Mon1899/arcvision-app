'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import LanguageToggle from '@/components/LanguageToggle';

export default function SignupPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({ email, password });
    setLoading(false);
    if (error) { setError(error.message); return; }
    if (data.session) {
      router.replace('/dashboard');
    } else {
      setCheckEmail(true);
    }
  }

  if (checkEmail) {
    return (
      <div className="auth-wrap">
        <div className="auth-card">
          <img src="/logo.png" alt="Arc Vision Design & Construction" />
          <h2>{t('checkEmail')}</h2>
          <p>We sent a confirmation link to {email}. Click it, then come back and sign in.</p>
          <Link href="/login" className="btn btn-ghost" style={{ justifyContent: 'center' }}>{t('goToSignIn')}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}><LanguageToggle /></div>
        <img src="/logo.png" alt="Arc Vision Design & Construction" />
        <h2>{t('createAccount')}</h2>
        <p>{t('setUpLedger')}</p>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>{t('email')}</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label>{t('password')}</label>
            <input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <div className="auth-error">{error}</div>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading} type="submit">
            {loading ? t('creatingAccount') : t('createAccount')}
          </button>
        </form>
        <div className="auth-switch">
          {t('alreadyHaveAccount')} <Link href="/login">{t('signIn')}</Link>
        </div>
      </div>
    </div>
  );
}
