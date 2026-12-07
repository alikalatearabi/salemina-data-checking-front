export const API: string = import.meta.env.VITE_API_BASE_URL;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export const session = {
  get token() { return localStorage.getItem('token'); },
  get username() { return localStorage.getItem('username') ?? ''; },
  set(token: string, username: string) {
    localStorage.setItem('token', token);
    localStorage.setItem('username', username);
  },
  clear() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
  },
};

export async function api<T = any>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API + path, {
      method: init.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(session.token ? { Authorization: `Bearer ${session.token}` } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new ApiError('ارتباط با سرور برقرار نشد. اینترنت را بررسی کنید و دوباره امتحان کنید.', 0);
  }
  const data = await res.json().catch(() => null);
  if (res.status === 401 && session.token) {
    session.clear();
    location.assign(`${import.meta.env.BASE_URL}login`);
  }
  if (!res.ok) {
    const message = [data?.message].flat().filter(Boolean).join('، ');
    throw new ApiError(message || 'سرور خطا داد. دوباره امتحان کنید.', res.status);
  }
  return data as T;
}
