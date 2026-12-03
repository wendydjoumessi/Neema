import { LanguageSwitch } from '@/i18n/LanguageSwitch';
import { tr } from '@/i18n';
import { useEffect, useRef, useState } from 'react';
import { Mail, Lock, ArrowLeft, Eye, EyeOff, ShieldCheck, LoaderCircle, MapPin, Globe2, Map as MapIcon, Home, ChevronDown, AtSign, KeyRound, HeartHandshake, Link2 } from 'lucide-react';
import { CAMEROON, COUNTRIES, REGIONS } from '@/neema/location';
import { cn } from '@/lib/utils';
import { Segmented } from '@/neema/ui';
import { PregnantArt, SupportArt } from '@/neema/art';
import { friendlyError, signInAs, signUp, signUpPartner, type Journey } from '@/lib/account';
import logo from '@/assets/logo.png';
import { Button } from '@/components/ui/button';
import { isPasswordLeaked } from '@/lib/pwned';
import { fieldErrors, loginSchema, partnerSignupSchema, RELATIONSHIPS, signupSchema, type Relationship } from '@/lib/form-validation';
import { toast } from 'sonner';

interface AuthScreenProps {
  /** Called once the person is signed in with a real account. */
  onSignedIn: (userId: string) => void;
  onBack: () => void;
  /** Opens Contact us (used by Forgot password). */
  onContact?: () => void;
  defaultRole: 'mother' | 'partner';
  /** What she chose in "What brings you to Neema?", saved with a new account. */
  journey?: Journey;
}

type Mode = 'login' | 'signup' | 'forgot';

const LEAKED_MSG = 'This password has appeared in a data breach. Choose a different password you haven’t used before.';

const RELATIONSHIP_LABEL: Record<Relationship, string> = {
  partner: 'Husband or partner', mother: 'Mother', sister: 'Sister', friend: 'Friend', other: 'Other family',
};

export function AuthScreen({ onSignedIn, onBack, onContact, defaultRole, journey }: AuthScreenProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<Mode>('login');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [validation, setValidation] = useState<Record<string, string>>({});
  const pending = useRef(false);

  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [country, setCountry] = useState<string>(CAMEROON);
  const [region, setRegion] = useState('');
  const [city, setCity] = useState('');
  const [relationship, setRelationship] = useState<Relationship | ''>('');
  const [inviteCode, setInviteCode] = useState('');
  const isPartner = defaultRole === 'partner';
  /** Leaked-password check while typing: true = on the leaked list, null = unknown. */
  const [leaked, setLeaked] = useState<boolean | null>(null);

  useEffect(() => {
    setLeaked(null);
    if (mode !== 'signup' || signupPassword.length < 6) return;
    const ctrl = new AbortController();
    const id = window.setTimeout(() => { isPasswordLeaked(signupPassword, ctrl.signal).then((r) => { if (!ctrl.signal.aborted) setLeaked(r); }); }, 500);
    return () => { window.clearTimeout(id); ctrl.abort(); };
  }, [signupPassword, mode]);

  const run = async (fn: () => Promise<void>) => {
    if (pending.current) return;
    pending.current = true;
    setError('');
    setNotice('');
    setIsLoading(true);
    try {
      await fn();
    } catch (e) {
      const msg = friendlyError(e);
      if (msg === LEAKED_MSG) {
        // Show it on the password box itself, where it can be fixed.
        setLeaked(true);
        setValidation((v) => ({ ...v, password: msg }));
        // The box is re-enabled when the request finishes; focus it then.
        window.setTimeout(() => document.getElementById('signup-password')?.focus(), 0);
      } else {
        setError(msg);
      }
    } finally {
      pending.current = false;
      setIsLoading(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const result = loginSchema.safeParse({ username: loginUsername, password: loginPassword });
    if (!result.success) {
      const errors = fieldErrors(result.error);
      setValidation(errors);
      document.getElementById(`login-${Object.keys(errors)[0]}`)?.focus();
      return;
    }
    setValidation({});
    run(async () => {
      const user = await signInAs(loginUsername, loginPassword, defaultRole);
      if (user) onSignedIn(user.id);
    });
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    if (pending.current) return;
    setError('');
    setNotice('');
    if (isPartner) { handlePartnerSignup(); return; }
    const result = signupSchema.safeParse({ username: signupUsername, email: signupEmail, password: signupPassword, country, region, city });
    if (!result.success) {
      const errors = fieldErrors(result.error);
      setValidation(errors);
      document.getElementById(`signup-${Object.keys(errors)[0]}`)?.focus();
      return;
    }
    if (leaked) { setValidation({ password: LEAKED_MSG }); document.getElementById('signup-password')?.focus(); return; }
    setValidation({});
    run(async () => {
      const v = result.data as { username: string; email: string; password: string; country: string; region: string; city: string };
      const { user } = await signUp({ ...v, role: defaultRole, journey });
      if (!user) throw new Error('Account creation did not return a user');
      setSignupPassword('');
      toast.success(tr('Your account is ready. You’re signed in.'));
      onSignedIn(user.id);
    });
  };

  const handlePartnerSignup = () => {
    const result = partnerSignupSchema.safeParse({ relationship, username: signupUsername, email: signupEmail, password: signupPassword, code: inviteCode });
    if (!result.success) {
      const errors = fieldErrors(result.error);
      setValidation(errors);
      document.getElementById(`signup-${Object.keys(errors)[0]}`)?.focus();
      return;
    }
    if (leaked) { setValidation({ password: LEAKED_MSG }); document.getElementById('signup-password')?.focus(); return; }
    setValidation({});
    run(async () => {
      const v = result.data as Parameters<typeof signUpPartner>[0];
      const { user } = await signUpPartner(v);
      if (!user) throw new Error('Account creation did not return a user');
      setSignupPassword('');
      toast.success(tr('Your account is ready. You’re signed in.'));
      onSignedIn(user.id);
    });
  };

  const switchMode = (m: Mode) => {
    if (pending.current) return;
    setMode(m);
    setError('');
    setNotice('');
    setValidation({});
  };

  const isLogin = mode === 'login';
  const passwordHelp = validation.password ? null : leaked ? (
    <p id="password-help" role="status" className="neema-fade -mt-2 rounded-xl bg-neema-ochre-soft px-3.5 py-2.5 text-[15px] leading-[21px] text-neema-ochre-ink">
      <span className="font-semibold">{tr('This password is on a list of leaked passwords.')}</span> {tr('Choose another one. Tip: three words you’ll remember and a number, e.g. mango-river-27.')}
    </p>
  ) : (
    <p id="password-help" className={cn('-mt-2 text-sm', leaked === false ? 'font-medium text-neema-success-ink' : 'text-neema-muted-strong')}>
      {tr(leaked === false ? 'Good: this password isn’t on the leaked list.' : 'Use at least 6 characters. Tip: three words you’ll remember and a number, e.g. mango-river-27.')}
    </p>
  );
  const inputCls = 'min-h-[52px] w-full rounded-xl border border-neema-border bg-white pl-11 pr-4 text-base text-neema-ink placeholder:text-neema-muted transition-colors duration-150 focus:border-neema-primary focus:outline-none focus:ring-2 focus:ring-neema-primary/30';
  const field = (id: string, label: string, Icon: typeof Mail, props: React.InputHTMLAttributes<HTMLInputElement>, eye = false) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold text-neema-ink">{tr(label)}</label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-neema-muted" />
        <input id={id} required disabled={isLoading} aria-invalid={!!validation[id.replace(/^(signup|login)-/, '')]} aria-describedby={validation[id.replace(/^(signup|login)-/, '')] ? `${id}-error` : id === 'signup-password' ? 'password-help' : undefined} className={cn(inputCls, eye && 'pr-12')} {...props} placeholder={tr(props.placeholder)} onChange={(e) => {
          props.onChange?.(e);
          setError('');
          setValidation((current) => { const next = { ...current }; delete next[id.replace(/^(signup|login)-/, '')]; return next; });
        }} />
        {eye && (
          <button type="button" disabled={isLoading} onClick={() => setShowPassword(!showPassword)} aria-label={tr(showPassword ? 'Hide password' : 'Show password')}
            className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-neema-muted-strong hover:text-neema-ink">
            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        )}
      </div>
      {validation[id.replace(/^(signup|login)-/, '')] && <p id={`${id}-error`} role="alert" className="text-sm font-medium text-neema-dark">{tr(validation[id.replace(/^(signup|login)-/, '')])}</p>}
    </div>
  );
  const pwType = showPassword ? 'text' : 'password';
  const select = (id: string, label: string, Icon: typeof Mail, value: string, onChange: (v: string) => void, options: readonly string[], placeholder: string) => {
    const key = id.replace(/^(signup|login)-/, '');
    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-[13px] font-semibold text-neema-ink">{tr(label)}</label>
        <div className="relative">
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-neema-muted" />
          <select id={id} disabled={isLoading} value={value} aria-invalid={!!validation[key]} aria-describedby={validation[key] ? `${id}-error` : undefined}
            onChange={(e) => { onChange(e.target.value); setError(''); setValidation((c) => { const n = { ...c }; delete n[key]; return n; }); }}
            className={cn(inputCls, 'appearance-none pr-10', !value && 'text-neema-muted')}>
            <option value="" disabled>{tr(placeholder)}</option>
            {options.map((o) => <option key={o} value={o}>{tr(o)}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-neema-muted" />
        </div>
        {validation[key] && <p id={`${id}-error`} role="alert" className="text-sm font-medium text-neema-dark">{tr(validation[key])}</p>}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-neema-cream font-sans text-neema-ink">
      <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col pb-8">
        {/* Warm illustrated header */}
        <div className="relative overflow-hidden rounded-b-[36px] bg-gradient-to-br from-neema-primary-soft via-[#FBE3D6] to-neema-ochre-soft px-5 pb-16 pt-3">
          <div aria-hidden="true" className="neema-drift absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/40" />
          <div aria-hidden="true" className="neema-drift-slow absolute -bottom-14 -left-10 h-40 w-40 rounded-full bg-neema-primary/10" />
          <header className="relative flex items-center justify-between">
            <button type="button" disabled={isLoading} onClick={onBack} className="flex min-h-[48px] items-center gap-1.5 rounded-full bg-white/70 px-3 font-semibold text-neema-dark backdrop-blur transition-colors duration-150 hover:bg-white">
              <ArrowLeft className="h-5 w-5" /> {tr(" Back")}</button>
            <div className="flex items-center gap-2"><LanguageSwitch className="bg-white/70" /><img src={logo} alt={tr("Neema — Care for Every Stage")} className="h-12 w-auto" /></div>
          </header>
          <div className="relative mt-5 flex items-end gap-3">
            <div key={mode} className="neema-rise min-w-0 flex-1">
              <div className="text-[13px] font-semibold uppercase tracking-[0.08em] text-neema-dark">{tr(defaultRole === 'mother' ? "Mother’s account" : "Support person’s account")}</div>
              <h1 className="font-sans mt-2 text-3xl font-bold leading-tight">{tr(mode === 'forgot' ? 'Reset your password' : isLogin ? 'Welcome back' : isPartner ? 'Join her on Neema' : 'Create your account')}</h1>
              <p className="mt-2 text-lg text-neema-muted-strong">
                {tr(defaultRole === 'mother' ? 'Your pregnancy and family care, in one place.' : 'Stay close and support the mother.')}
              </p>
            </div>
            <span aria-hidden="true" className="neema-float block h-24 w-24 flex-none sm:h-28 sm:w-28">
              {defaultRole === 'mother' ? <PregnantArt className="h-full w-full" /> : <SupportArt className="h-full w-full" />}
            </span>
          </div>
        </div>

        <div className="relative -mt-10 flex flex-1 flex-col px-5">
        <div className="neema-card-in rounded-[28px] bg-white p-1.5 shadow-neema-card [animation-delay:150ms]">
        {mode !== 'forgot' && (
          <Segmented label="Account" value={mode} onChange={switchMode}
            options={[{ id: 'login', label: 'Log in' }, { id: 'signup', label: 'Sign up' }]} />
        )}
        {notice && <p role="status" className="neema-fade mx-3.5 mt-4 rounded-xl bg-neema-success-soft px-4 py-3 font-medium text-neema-success-ink">{tr(notice)}</p>}
        {error && <p role="alert" className="neema-fade mx-3.5 mt-4 rounded-xl bg-neema-primary-soft px-4 py-3 font-medium text-neema-dark">{tr(error)}</p>}

        <section key={mode} aria-busy={isLoading} className="neema-stagger p-3.5 pt-5">
          {mode === 'forgot' ? (
            <div className="flex flex-col gap-4">
              <p className="text-neema-muted-strong">{tr("Neema accounts use a username, so we can’t send a reset link. Contact us and the Neema team will help you choose a new password.")}</p>
              {onContact && <button type="button" onClick={onContact} className="min-h-[56px] rounded-xl bg-neema-dark text-lg font-semibold text-neema-cream">{tr("Contact us")}</button>}
              <button type="button" onClick={() => switchMode('login')} className="min-h-[48px] font-semibold text-neema-dark">{tr("Back to log in")}</button>
            </div>
          ) : isLogin ? (
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              {field('login-username', 'Username', AtSign, { type: 'text', placeholder: 'Your username', value: loginUsername, onChange: (e) => setLoginUsername(e.target.value), autoComplete: 'username', autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false })}
              {field('login-password', 'Password', Lock, { type: pwType, placeholder: 'Your password', value: loginPassword, onChange: (e) => setLoginPassword(e.target.value), autoComplete: 'current-password' }, true)}
              <button type="button" onClick={() => switchMode('forgot')} className="-mt-1 self-end min-h-[48px] px-1 text-[15px] font-semibold text-neema-dark hover:underline">{tr("Forgot password?")}</button>
              <SubmitBtn loading={isLoading} pendingText="Logging in…">{tr("Log in")}</SubmitBtn>
              {isPartner && (
                <p className="flex items-start gap-2.5 rounded-2xl bg-neema-lilac px-4 py-3 text-[15px] leading-[21px]">
                  <Link2 aria-hidden="true" className="mt-0.5 h-5 w-5 flex-none text-neema-lilac-ink" />
                  <span><span className="font-semibold">{tr("New here?")}</span> {tr("Ask her for her Neema code, then tap Sign up. Your account stays separate from hers.")}</span>
                </p>
              )}
            </form>
          ) : isPartner ? (
            <form noValidate onSubmit={handleSignup} className="flex flex-col gap-4">
              <div className="flex items-start gap-3 rounded-2xl bg-neema-lilac p-4">
                <span aria-hidden="true" className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-white text-neema-lilac-ink"><HeartHandshake className="h-5 w-5" /></span>
                <p className="text-[15px] leading-[21px]">{tr("You get your own account. She chooses what to share with you, and can stop at any time. You can’t see her private notes or health details.")}</p>
              </div>
              <fieldset className="flex flex-col gap-2" aria-describedby={validation.relationship ? 'signup-relationship-error' : undefined}>
                <legend className="mb-1.5 text-[13px] font-semibold text-neema-ink">{tr("You are her…")}</legend>
                <div id="signup-relationship" tabIndex={-1} role="radiogroup" aria-label={tr("You are her…")} className="flex flex-wrap gap-2">
                  {RELATIONSHIPS.map((r) => (
                    <button key={r} type="button" role="radio" aria-checked={relationship === r} disabled={isLoading}
                      onClick={() => { setRelationship(r); setValidation((c) => { const n = { ...c }; delete n.relationship; return n; }); }}
                      className={cn('min-h-[44px] rounded-full border px-4 text-[15px] font-semibold transition-colors duration-150',
                        relationship === r ? 'border-neema-dark bg-neema-dark text-neema-cream' : 'border-neema-border bg-white text-neema-ink hover:border-neema-primary')}>
                      {tr(RELATIONSHIP_LABEL[r])}
                    </button>
                  ))}
                </div>
                {validation.relationship && <p id="signup-relationship-error" role="alert" className="text-sm font-medium text-neema-dark">{tr(validation.relationship)}</p>}
              </fieldset>
              {field('signup-username', 'Username', AtSign, { type: 'text', placeholder: 'e.g. paul_f', value: signupUsername, onChange: (e) => setSignupUsername(e.target.value), autoComplete: 'username', autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false, maxLength: 24 })}
              <p className="-mt-2 text-sm text-neema-muted-strong">{tr("You’ll use it to log in. Letters, numbers, dots or underscores.")}</p>
              {field('signup-email', 'Email (optional)', Mail, { type: 'email', placeholder: 'you@example.com', value: signupEmail, onChange: (e) => setSignupEmail(e.target.value), autoComplete: 'email', maxLength: 254, required: false })}
              {field('signup-password', 'Password', Lock, { type: pwType, placeholder: 'Create a password', value: signupPassword, onChange: (e) => setSignupPassword(e.target.value), autoComplete: 'new-password', minLength: 6 }, true)}
              {passwordHelp}
              <div className="flex flex-col gap-3 rounded-2xl bg-neema-cream p-4">
                {field('signup-code', 'Her invite code (optional)', KeyRound, { type: 'text', placeholder: 'K7P4MX', value: inviteCode, onChange: (e) => setInviteCode(e.target.value.toUpperCase()), autoComplete: 'off', autoCapitalize: 'characters', spellCheck: false, maxLength: 9, required: false, className: cn(inputCls, 'font-mono tracking-[0.25em] uppercase') })}
                <p className="text-sm text-neema-muted-strong">{tr("She finds it in Neema: Profile › Invite a support person. No code yet? You can add it after you sign up.")}</p>
              </div>
              <SubmitBtn loading={isLoading} pendingText="Creating your account…">{tr("Create my support account")}</SubmitBtn>
            </form>
          ) : (
            <form noValidate onSubmit={handleSignup} className="flex flex-col gap-4">
              {field('signup-username', 'Username', AtSign, { type: 'text', placeholder: 'e.g. amina_n', value: signupUsername, onChange: (e) => setSignupUsername(e.target.value), autoComplete: 'username', autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false, maxLength: 24 })}
              <p className="-mt-2 text-sm text-neema-muted-strong">{tr("You’ll use it to log in. Letters, numbers, dots or underscores.")}</p>
              {field('signup-email', 'Email (optional)', Mail, { type: 'email', placeholder: 'you@example.com', value: signupEmail, onChange: (e) => setSignupEmail(e.target.value), autoComplete: 'email', maxLength: 254, required: false })}
              {field('signup-password', 'Password', Lock, { type: pwType, placeholder: 'Create a password', value: signupPassword, onChange: (e) => setSignupPassword(e.target.value), autoComplete: 'new-password', minLength: 6 }, true)}
              {passwordHelp}
              <fieldset className="flex flex-col gap-4 rounded-2xl bg-neema-cream p-4">
                <legend className="sr-only">{tr("Where you live")}</legend>
                <div className="flex items-start gap-2.5">
                  <span aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-white text-neema-dark"><MapPin className="h-5 w-5" /></span>
                  <p className="text-[15px] leading-[21px] text-neema-muted-strong"><span className="font-semibold text-neema-ink">{tr("Where do you live?")}</span> {tr(" Neema suggests foods from your local markets and exercise that suits your climate.")}</p>
                </div>
                {select('signup-country', 'Country', Globe2, country, (v) => { setCountry(v); setRegion(''); }, COUNTRIES, 'Choose your country')}
                {country === CAMEROON
                  ? select('signup-region', 'Region', MapIcon, region, setRegion, REGIONS, 'Choose your region')
                  : field('signup-region', 'Region or state (optional)', MapIcon, { type: 'text', placeholder: 'e.g. Île-de-France', value: region, onChange: (e) => setRegion(e.target.value), maxLength: 60, required: false })}
                {field('signup-city', 'Town and neighbourhood (optional)', Home, { type: 'text', placeholder: 'e.g. Bonamoussadi, Douala', value: city, onChange: (e) => setCity(e.target.value), autoComplete: 'address-level2', maxLength: 80, required: false })}
              </fieldset>
              <SubmitBtn loading={isLoading} pendingText="Creating your account…">{tr("Create account")}</SubmitBtn>
            </form>
          )}
        </section>
        </div>

        <p className="mt-auto flex items-start justify-center gap-2 pt-8 text-center text-sm text-neema-muted-strong">
          <ShieldCheck className="mt-0.5 h-4 w-4 flex-none text-neema-success-ink" />
          {tr("Your data stays private. Neema never sells it and shows no ads.")}</p>
        </div>
      </div>
    </div>
  );
}

function SubmitBtn({ loading, children, pendingText }: { loading: boolean; children: React.ReactNode; pendingText: string }) {
  return (
    <Button type="submit" variant="ghost" disabled={loading}
      className="neema-shine mt-1 min-h-[56px] w-full whitespace-normal rounded-xl bg-neema-dark px-4 text-lg text-neema-cream shadow-neema-hero hover:bg-neema-dark hover:text-neema-cream disabled:opacity-60">
      {tr(loading ? <span role="status" className="flex items-center gap-2"><LoaderCircle aria-hidden="true" className="h-5 w-5 motion-safe:animate-spin" />{tr(pendingText)}</span> : children)}
    </Button>
  );
}
