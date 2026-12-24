import { useEffect, useState, type ReactNode, type FormEvent } from 'react';
import AppLogo from './AppLogo';
import { makeClient, LAB_KEY_STORAGE } from './supabaseClient';

const checkCode = async (code: string): Promise<boolean> => {
  const { data, error } = await makeClient(code).rpc('lab_key_ok');
  return !error && data === true;
};

export default function AuthGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<'checking' | 'open' | 'locked'>('checking');
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let saved = '';
    try { saved = localStorage.getItem(LAB_KEY_STORAGE) || ''; } catch { /* ignore */ }
    if (!saved) { setStatus('locked'); return; }
    checkCode(saved)
      .then(ok => setStatus(ok ? 'open' : 'locked'))
      .catch(() => setStatus('open')); // offline: keep the app open
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg('');
    const value = code.trim();
    if (await checkCode(value)) {
      try { localStorage.setItem(LAB_KEY_STORAGE, value); } catch { /* ignore */ }
      window.location.reload();
    } else {
      setMsg('الاسم غلط');
      setBusy(false);
    }
  };

  if (status === 'checking') return null;
  if (status === 'open') return <>{children}</>;

  return (
    <div dir="rtl" className="min-h-screen flex items-center justify-center p-4 text-text font-arabic">
      <form onSubmit={submit} className="w-full max-w-sm glass rounded-[2rem] p-6 space-y-4">
        <div className="flex flex-col items-center gap-3 pb-2">
          <AppLogo size={56} />
          <h1 className="text-xl font-bold text-center">VERTICAL LAB</h1>
        </div>
        <input required autoFocus autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="اكتب الاسم" value={code}
          onChange={e => setCode(e.target.value)}
          className="field text-center font-mono" dir="ltr" />
        {msg && <p className="text-sm text-danger text-center">{msg}</p>}
        <button disabled={busy} type="submit" className="btn-primary w-full disabled:opacity-50">
          {busy ? '...' : 'دخول'}
        </button>
      </form>
    </div>
  );
}
