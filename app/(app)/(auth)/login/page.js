import { redirect } from 'next/navigation';
import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner } from '@/lib/web/auth.mjs';
import { googleConfigured } from '@/lib/web/google.mjs';
import { siteUrl } from '@/lib/web/urls.mjs';
import { LoginForm } from '../../(console)/settings/account-client';
import GoogleButton from '../../google-button';

export const metadata = { title: 'Sign in · reactive.to' };

const ERRORS = {
  link: 'That link has expired or was already used. Request a new one.',
  google: 'Google sign-in did not complete. Try again or use an email link.',
  'google-off': 'Google sign-in is not available right now. Use an email link.',
};

export default async function Login({ searchParams }) {
  if (getUserByOwner(await getOwner())) redirect('/dashboard');
  const { error } = await searchParams;
  return (
    <div className="auth-card">
      <h1>Sign in to Reactive</h1>
      <p className="muted">No password. Your projects and plan follow you to any device.</p>
      {ERRORS[error] && <div className="error">{ERRORS[error]}</div>}
      {googleConfigured() && <><GoogleButton /><div className="or"><span>or</span></div></>}
      <LoginForm />
      <p className="fine">By continuing you agree to the <a href={`${siteUrl()}/terms`}>Terms</a> and <a href={`${siteUrl()}/privacy`}>Privacy Policy</a>.</p>
    </div>
  );
}
