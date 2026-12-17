'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { LogOut, ShieldCheck, UserRound, UsersRound } from 'lucide-react';
import { useDo4You } from '@/lib/store';
import type { UserRole } from '@/lib/types';

const LOGIN_MODES: Array<{
  role: Exclude<UserRole, 'visitor'>;
  title: string;
  description: string;
  icon: React.ReactNode;
}> = [
  { role: 'main_admin', title: 'Main Admin', description: 'Manage tournaments and assign Volunteer Hosts.', icon: <ShieldCheck className="w-5 h-5" /> },
  { role: 'volunteer_host', title: 'Volunteer Host', description: 'Apply with the same Google account you will use to sign in, then score assigned matches.', icon: <UsersRound className="w-5 h-5" /> },
  { role: 'player', title: 'Player', description: 'Register your team and follow tournament fixtures.', icon: <UserRound className="w-5 h-5" /> },
];

function LoginInner() {
  const searchParams = useSearchParams();
  const { store, supabaseReady, lastError, signInWithGoogle, signOut } = useDo4You();
  const [pendingRole, setPendingRole] = useState<UserRole | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const volunteerFormUrl = process.env.NEXT_PUBLIC_VOLUNTEER_FORM_URL?.trim();
  const role = store.session.role;
  const callbackError = searchParams.get('error');
  const callbackMessage = callbackError === 'auth_setup'
    ? 'Google sign-in could not finish. Check the Supabase URL, key, and redirect allowlist.'
    : callbackError === 'google_sign_in'
      ? 'Google sign-in failed. Please try again.'
      : null;

  const startGoogleSignIn = async (selectedRole: Exclude<UserRole, 'visitor'>) => {
    setActionError(null);
    setPendingRole(selectedRole);
    const next = `/login?mode=${selectedRole}`;
    await signInWithGoogle(next);
    setPendingRole(null);
  };

  return (
    <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0071E3]">Google sign-in</p>
        <h1 className="text-3xl font-extrabold text-[#0F172A]">Sign in to Do4You</h1>
        <p className="text-sm text-slate-600">Choose the account type you need. Supabase assigns roles after sign-in; this screen never lets an account grant itself staff access.</p>
      </header>

      {!supabaseReady && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Add the Supabase project URL and publishable key in <code>apps/web/.env.local</code> to enable Google sign-in.
        </div>
      )}
      {(callbackMessage || lastError || actionError) && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{actionError || callbackMessage || lastError}</div>
      )}

      {role !== 'visitor' ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0071E3]">{role.replace('_', ' ')}</p>
            <h2 className="text-lg font-bold text-[#0F172A]">{store.session.name}</h2>
            <p className="text-sm text-slate-500">{store.session.email}</p>
            {searchParams.get('mode') === 'main_admin' && role !== 'main_admin' && <p className="mt-2 text-xs text-red-700">This Google account has not been provisioned as Main Admin.</p>}
            {searchParams.get('mode') === 'volunteer_host' && role !== 'volunteer_host' && role !== 'main_admin' && <p className="mt-2 text-xs text-amber-800">Submit the Volunteer Host Google Form first. After approval, sign in again with the same account.</p>}
          </div>
          <div className="flex gap-2">
            <Link href="/profile" className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-semibold text-[#0F172A]">Profile</Link>
            <button type="button" onClick={() => void signOut()} className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-3.5 py-2 text-sm font-semibold text-white"><LogOut className="w-4 h-4" /> Log out</button>
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {LOGIN_MODES.map((mode) => (
            <article key={mode.role} className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-[#0071E3]">
                {mode.icon}
                <h2 className="font-bold text-[#0F172A]">{mode.title}</h2>
              </div>
              <p className="min-h-12 text-sm text-slate-600">{mode.description}</p>
              {mode.role === 'volunteer_host' && (
                <div className="space-y-2">
                  {volunteerFormUrl ? (
                    <a href={volunteerFormUrl} target="_blank" rel="noopener noreferrer" className="block rounded-lg border border-slate-300 px-3.5 py-2.5 text-center text-sm font-semibold text-[#0F172A] hover:bg-slate-50">Open Volunteer Application</a>
                  ) : (
                    <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">Configure the existing Google Form URL in <code>NEXT_PUBLIC_VOLUNTEER_FORM_URL</code>.</p>
                  )}
                </div>
              )}
              <button
                type="button"
                disabled={!supabaseReady || pendingRole !== null}
                onClick={() => void startGoogleSignIn(mode.role)}
                className="mt-auto rounded-lg bg-[#0071E3] px-3.5 py-2.5 text-sm font-bold text-white hover:bg-[#005BB5] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pendingRole === mode.role ? 'Connecting to Google…' : 'Continue with Google'}
              </button>
            </article>
          ))}
        </section>
      )}

      <p className="text-xs text-slate-500">New Google accounts receive the Player role. Main Admin access is provisioned by the project owner. Volunteer Hosts receive access only after the existing Google Form approval.</p>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<main className="max-w-4xl mx-auto px-4 py-8 text-sm text-slate-500">Loading login…</main>}><LoginInner /></Suspense>;
}
