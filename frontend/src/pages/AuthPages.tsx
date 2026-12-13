import { type FormEvent, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { btnPrimary, inputClass, labelClass } from '../components/ui';
import { errorMessage } from '../lib/errors';

function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="mx-auto grid min-h-screen max-w-5xl items-center gap-10 px-4 py-10 md:grid-cols-2">
      <div>
        <p className="font-display text-3xl font-extrabold">BoxOffice</p>
        <h1 className="mt-6 text-4xl font-bold leading-tight md:text-5xl">{title}</h1>
        <p className="mt-4 max-w-md text-lg text-muted">{subtitle}</p>
      </div>
        <div className="rounded-2xl border border-line bg-ticket p-6 sm:p-8">
        {children}
        <p className="mt-6 border-t border-dashed border-line pt-4 text-sm text-muted">{footer}</p>
      </div>
    </div>
  );
}

function useAuthForm(submit: () => Promise<void>) {
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await submit();
      navigate((location.state as { from?: string } | null)?.from ?? '/', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }
  return { error, busy, onSubmit };
}

export function LoginPage() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const form = useAuthForm(() => login(email, password));
  if (user) return <Navigate to="/" replace />;

  return (
    <AuthShell
      title="Your next night out starts here."
      subtitle="Log in to see what is on and book your seats."
      footer={<>New here? <Link className="font-semibold text-action underline" to="/register">Create an account</Link></>}
    >
      <form onSubmit={form.onSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className={labelClass}>Email</label>
          <input id="email" type="email" required autoComplete="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="password" className={labelClass}>Password</label>
          <input id="password" type="password" required autoComplete="current-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {form.error && <p role="alert" className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{form.error}</p>}
        <button type="submit" className={`${btnPrimary} w-full`} disabled={form.busy}>{form.busy ? 'Logging in…' : 'Log in'}</button>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { user, register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const form = useAuthForm(() => register(name, email, password));
  if (user) return <Navigate to="/" replace />;

  return (
    <AuthShell
      title="Create your account."
      subtitle="It takes a minute, and you can book tickets straight away."
      footer={<>Already registered? <Link className="font-semibold text-action underline" to="/login">Log in</Link></>}
    >
      <form onSubmit={form.onSubmit} className="space-y-4">
        <div>
          <label htmlFor="name" className={labelClass}>Full name</label>
          <input id="name" required maxLength={100} autoComplete="name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="email" className={labelClass}>Email</label>
          <input id="email" type="email" required autoComplete="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="password" className={labelClass}>Password</label>
          <input id="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
          <p className="mt-1 text-xs text-muted">At least 8 characters.</p>
        </div>
        {form.error && <p role="alert" className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{form.error}</p>}
        <button type="submit" className={`${btnPrimary} w-full`} disabled={form.busy}>{form.busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </AuthShell>
  );
}
