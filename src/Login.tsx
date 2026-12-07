import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, ApiError, session } from './api';

export default function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (session.token) return <Navigate to="/dashboard" replace />;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { username, password } = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError('');
    try {
      const res = await api('/admin/auth/login', { method: 'POST', body: { username, password } });
      session.set(res.token, username);
      navigate('/dashboard');
    } catch (err) {
      setError((err as ApiError).message);
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <form onSubmit={submit}>
        <img src={`${import.meta.env.BASE_URL}Logo.svg`} alt="" />
        <h1>بررسی داده‌ی سالمینا</h1>
        <label>
          نام کاربری
          <input name="username" required autoFocus autoComplete="username" dir="ltr" />
        </label>
        <label>
          رمز عبور
          <input name="password" type="password" required autoComplete="current-password" dir="ltr" />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'در حال ورود…' : 'ورود'}</button>
      </form>
    </div>
  );
}
