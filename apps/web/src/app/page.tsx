'use client';

import { useState, useEffect, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSavedUserId, loginUser, saveUserId } from '../lib/api';

const inputClass =
  'h-12 w-full rounded-[10px] border border-border-card bg-surface px-3.5 text-[15px] text-stone-900 placeholder:text-stone-500 transition focus:border-primary focus:bg-card focus:outline-none focus:ring-3 focus:ring-primary/15';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (getSavedUserId()) {
      router.replace('/profile');
    }
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { user } = await loginUser({ email, password });
      saveUserId(user.id);
      router.push('/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <header className="flex flex-col gap-1.5 pt-2">
        <span className="text-xs font-bold tracking-widest uppercase text-accent">
          HIRED EXPERTS
        </span>
        <h1 className="text-[26px] leading-tight font-bold tracking-tight text-stone-900">
          Sign in
        </h1>
        <p className="text-sm leading-relaxed text-stone-600">
          Enter your email and password to view your profile and recent activity.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-[14px] border border-border-card bg-card p-5">
        {error && (
          <div className="rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-3 text-[13px] font-medium text-red-800">
            {error}
          </div>
        )}

        <form className="flex flex-col gap-3.5" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <label
              className="text-[13px] font-semibold text-stone-900"
              htmlFor="login-email"
            >
              Email
            </label>
            <input
              id="login-email"
              className={inputClass}
              type="email"
              name="email"
              autoComplete="email"
              placeholder="guillermo@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              className="text-[13px] font-semibold text-stone-900"
              htmlFor="login-password"
            >
              Password
            </label>
            <input
              id="login-password"
              className={inputClass}
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-[10px] bg-primary text-[15px] font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </section>

      <p className="text-center text-sm text-stone-600">
        Don&apos;t have an account?{' '}
        <Link className="font-semibold text-accent hover:underline" href="/register">
          Create account
        </Link>
      </p>
    </>
  );
}
