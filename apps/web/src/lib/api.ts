const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

const SESSION_KEY = 'user_challenge_user_id';

export type LogAction = 'create' | 'login' | 'logout' | 'update';

export interface User {
  id: string;
  name: string;
  phone_number: string;
  email: string;
  dt_created: string;
  dt_updated: string;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  action: LogAction;
  created_dt: string;
}

export interface AuthResponse {
  user: User;
}

export interface ProfileResponse {
  user: User;
  logs: ActivityLog[];
}

export interface RegisterPayload {
  name: string;
  phoneNumber: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  name: string;
  phoneNumber: string;
  email: string;
}

// Small fetch wrapper so all API errors throw a clean Error(message)
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string };

  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong. Please try again.');
  }

  return data as T;
}

export function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  return request<AuthResponse>('/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  return request<AuthResponse>('/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutUser(userId: string): Promise<{ message: string }> {
  return request<{ message: string }>('/logout', {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });
}

export function getUserProfile(userId: string, limit?: number, sortOrder?: 'ASC' | 'DESC'): Promise<ProfileResponse> {
  const url = new URL(`/users/${userId}`, API_BASE_URL);
  if (limit !== undefined) {
    url.searchParams.append('limit', String(limit));
  }
  if (sortOrder !== undefined) {
    url.searchParams.append('sortOrder', sortOrder);
  }

  return request<ProfileResponse>(url.pathname + url.search, {
    method: 'GET',
    cache: 'no-store',
  });
}

export function updateUserProfile(
  userId: string,
  payload: UpdateProfilePayload
): Promise<ProfileResponse> {
  return request<ProfileResponse>(`/users/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

// Keep the logged-in user ID in localStorage so page refreshes stay signed in
export function getSavedUserId(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(SESSION_KEY);
}

export function saveUserId(userId: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SESSION_KEY, String(userId));
}

export function clearUserId(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(SESSION_KEY);
}
