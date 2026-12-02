'use client';

import { useState, useEffect, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  clearUserId,
  getSavedUserId,
  getUserProfile,
  logoutUser,
  updateUserProfile,
  type ActivityLog,
  type LogAction,
  type User,
} from '../../lib/api';

const inputClass =
  'h-12 w-full rounded-[10px] border border-border-card bg-surface px-3.5 text-[15px] text-stone-900 placeholder:text-stone-500 transition focus:border-primary focus:bg-card focus:outline-none focus:ring-3 focus:ring-primary/15';

const badgeStyles: Record<LogAction, string> = {
  create: 'bg-teal-100 text-primary',
  login: 'bg-sky-100 text-sky-800',
  update: 'bg-amber-100 text-accent',
  logout: 'bg-stone-100 text-stone-600',
};

function formatTimestamp(value: string): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [isEditing, setIsEditing] = useState(false);

  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('ASC');

  useEffect(() => {
    const userId = getSavedUserId();
    if (!userId) {
      router.replace('/');
      return;
    }

    let cancelled = false;

    async function loadProfile(id: string) {
      try {
        const data = await getUserProfile(id, 20, sortOrder);
        if (cancelled) return;
        setUser(data.user);
        setLogs(data.logs || []);
        setName(data.user.name);
        setPhoneNumber(data.user.phone_number);
        setEmail(data.user.email);
      } catch {
        if (cancelled) return;
        clearUserId();
        router.replace('/');
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProfile(userId);
    return () => {
      cancelled = true;
    };
  }, [router]);

  function startEdit() {
    if (!user) return;
    setError('');
    setSuccess('');
    setName(user.name);
    setPhoneNumber(user.phone_number);
    setEmail(user.email);
    setIsEditing(true);
  }

  function cancelEdit() {
    setError('');
    setIsEditing(false);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;

    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const data = await updateUserProfile(user.id, {
        name,
        phoneNumber,
        email,
      });
      setUser(data.user);
      setLogs(data.logs || []);
      setIsEditing(false);
      setSuccess('Profile updated.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update profile.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    if (!user) return;
    setLoggingOut(true);
    setError('');

    try {
      await logoutUser(user.id);
    } catch {
      // Clear local session even if the server request fails
    } finally {
      clearUserId();
      router.push('/');
    }
  }

  if (loading) {
    return (
      <section className="rounded-[14px] border border-border-card bg-card p-5">
        <p className="py-3 text-center text-sm text-stone-500">
          Loading profile...
        </p>
      </section>
    );
  }

  if (!user) {
    return null;
  }

  async function jair() {
    if (sortOrder === 'ASC') {
      setSortOrder('DESC');
    } else {
      setSortOrder('ASC');
    }

    const userId = getSavedUserId();
    if (userId) {
      try {
        const data = await getUserProfile(userId, 20, sortOrder);
        setLogs(data.logs || []);
      } catch {
        clearUserId();
        router.replace('/');
      }
    }

  }

  return (
    <>
      <header className="flex flex-col gap-1.5 pt-2">
        <span className="text-xs font-bold tracking-widest uppercase text-accent">
          Account
        </span>
        <h1 className="text-[26px] leading-tight font-bold tracking-tight text-stone-900">
          {user.name}
        </h1>
        <p className="text-sm leading-relaxed text-stone-600">
          Manage your contact details and review recent account activity.
        </p>
      </header>

      {error && (
        <div className="rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-3 text-[13px] font-medium text-red-800">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-[10px] border border-teal-200 bg-teal-50 px-3.5 py-3 text-[13px] font-medium text-primary">
          {success}
        </div>
      )}

      <section className="flex flex-col gap-4 rounded-[14px] border border-border-card bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-stone-900">
            {isEditing ? 'Edit Profile' : 'Profile Details'}
          </h2>
          {!isEditing && (
            <button
              type="button"
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-border-card px-3 text-[13px] font-semibold text-accent transition hover:border-accent hover:bg-amber-50"
              onClick={startEdit}
            >
              Edit
            </button>
          )}
        </div>

        {isEditing ? (
          <form className="flex flex-col gap-3.5" onSubmit={handleSave}>
            <div className="flex flex-col gap-1.5">
              <label
                className="text-[13px] font-semibold text-stone-900"
                htmlFor="edit-name"
              >
                Name
              </label>
              <input
                id="edit-name"
                className={inputClass}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                className="text-[13px] font-semibold text-stone-900"
                htmlFor="edit-phone"
              >
                Phone Number
              </label>
              <input
                id="edit-phone"
                className={inputClass}
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                className="text-[13px] font-semibold text-stone-900"
                htmlFor="edit-email"
              >
                Email
              </label>
              <input
                id="edit-email"
                className={inputClass}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-[10px] border border-border-card bg-surface text-[15px] font-semibold text-stone-900 transition hover:bg-page disabled:cursor-not-allowed disabled:opacity-60"
                onClick={cancelEdit}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-[10px] bg-primary text-[15px] font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-0.5 border-b border-page pb-2.5">
                <span className="text-xs font-semibold tracking-wide uppercase text-stone-500">
                  Name
                </span>
                <span className="text-[15px] font-medium break-words text-stone-900">
                  {user.name}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 border-b border-page pb-2.5">
                <span className="text-xs font-semibold tracking-wide uppercase text-stone-500">
                  Phone Number
                </span>
                <span className="text-[15px] font-medium break-words text-stone-900">
                  {user.phone_number}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-semibold tracking-wide uppercase text-stone-500">
                  Email
                </span>
                <span className="text-[15px] font-medium break-words text-stone-900">
                  {user.email}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1.5">
              <div className="flex flex-col gap-0.5 rounded-[10px] border border-border-card bg-surface px-3 py-2.5">
                <span className="text-xs font-semibold tracking-wide uppercase text-stone-500">
                  Created
                </span>
                <span className="text-xs font-medium text-stone-600">
                  {formatTimestamp(user.dt_created)}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 rounded-[10px] border border-border-card bg-surface px-3 py-2.5">
                <span className="text-xs font-semibold tracking-wide uppercase text-stone-500">
                  Updated
                </span>
                <span className="text-xs font-medium text-stone-600">
                  {formatTimestamp(user.dt_updated)}
                </span>
              </div>
            </div>
          </>
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-[14px] border border-border-card bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-stone-900">Recent Logs</h2>
          <button className="text-sm font-semibold text-accent border-b border-2px hover:border-accent transition" onClick={() => jair()}>
            Sort: {sortOrder === 'ASC' ? 'Oldest first' : 'Newest first'}
          </button>
        </div>

        {logs.length === 0 ? (
          <p className="py-3 text-center text-sm text-stone-500">
            No activity recorded yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {logs.map((log) => (
              <li
                key={log.id}
                className="flex items-center justify-between gap-2.5 rounded-[10px] border border-border-card bg-surface px-3 py-2.5"
              >
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold tracking-wide uppercase ${badgeStyles[log.action]}`}
                >
                  {log.action}
                </span>
                <span className="text-right text-xs text-stone-600">
                  {formatTimestamp(log.created_dt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <button
        type="button"
        className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-[10px] border border-border-card bg-surface text-[15px] font-semibold text-stone-900 transition hover:bg-page disabled:cursor-not-allowed disabled:opacity-60"
        onClick={handleLogout}
        disabled={loggingOut}
      >
        {loggingOut ? 'Logging out...' : 'Logout'}
      </button>
    </>
  );
}
