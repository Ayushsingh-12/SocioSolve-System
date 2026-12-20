import { useState } from 'react';
import { ArrowRight, CalendarDays, Eye, EyeOff, LockKeyhole, Mail, MapPin, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import heroImage from './assets/hero.png';
import './LoginPage.css';

const indianStatesAndTerritories = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal'
];

export default function LoginPage({ onAuthenticated, initialError }) {
  const [resetToken, setResetToken] = useState(
    () => new URLSearchParams(window.location.hash.slice(1)).get('reset') || ''
  );
  const [mode, setMode] = useState(() => (
    new URLSearchParams(window.location.hash.slice(1)).has('reset') ? 'reset' : 'login'
  ));
  const [name, setName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [state, setState] = useState('');
  const [village, setVillage] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(initialError || '');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isRegistering = mode === 'register';
  const isForgotting = mode === 'forgot';
  const isResetting = mode === 'reset';
  const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (isResetting && password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }
    setSubmitting(true);

    try {
      const endpoint = isRegistering
        ? 'register'
        : isForgotting
          ? 'forgot-password'
          : isResetting
            ? 'reset-password'
            : 'login';
      const body = isRegistering
        ? { name, dateOfBirth, gender, state, village, email, password }
        : isForgotting
          ? { email }
          : isResetting
            ? { token: resetToken, password }
            : { email, password };
      const response = await fetch(`${API_BASE_URL}/api/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        const remainingAttempts = Number.isInteger(result.attemptsRemaining)
          ? ` ${result.attemptsRemaining} attempt${result.attemptsRemaining === 1 ? '' : 's'} remaining.`
          : '';
        throw new Error(`${result.error || 'Unable to complete your request. Please try again.'}${remainingAttempts}`);
      }
      if (isForgotting) {
        setNotice(result.message);
      } else if (isResetting) {
        setMode('login');
        setResetToken('');
        setPassword('');
        setConfirmPassword('');
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
        setNotice(result.message);
      } else if (isRegistering || endpoint === 'login') {
        onAuthenticated(result.user);
      }
    } catch (requestError) {
      setError(requestError instanceof TypeError
        ? 'Could not connect to SocioSolve. Check that the backend server is running.'
        : requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError('');
    setNotice('');
  }

  return (
    <main className="auth-page">
      <section className="auth-showcase" aria-label="About SocioSolve">
        <div className="auth-brand">
          <span className="auth-brand-mark"><Sparkles size={20} /></span>
          <span>SocioSolve <strong>(S3)</strong></span>
        </div>
        <div className="auth-showcase-copy">
          <span className="auth-eyebrow">A better future, built together</span>
          <h1>Small actions.<br />Lasting change.</h1>
          <p>Bring communities, academia, and industry together to solve the challenges that matter.</p>
        </div>
        <div className="auth-art" aria-hidden="true">
          <img src={heroImage} alt="" />
          <span className="auth-orbit auth-orbit-one" />
          <span className="auth-orbit auth-orbit-two" />
        </div>
        <div className="auth-showcase-footer">
          <span className="auth-live-dot" />
          <span>Communities creating impact together</span>
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand">
            <span className="auth-brand-mark"><Sparkles size={18} /></span>
            <span>SocioSolve <strong>(S3)</strong></span>
          </div>
          <div className="auth-heading">
            <span className="auth-heading-icon"><ShieldCheck size={19} /></span>
            <p className="auth-eyebrow">YOUR COMMUNITY, YOUR IMPACT</p>
            <h2>
              {isRegistering
                ? 'Create your account'
                : isForgotting
                  ? 'Forgot your password?'
                  : isResetting
                    ? 'Choose a new password'
                    : 'Welcome back'}
            </h2>
            <p className="auth-subtitle">
              {isRegistering
                ? 'Join the people making their communities better.'
                : isForgotting
                  ? 'Enter your email and we’ll send you a secure reset link.'
                  : isResetting
                    ? 'Choose a new password for your SocioSolve account.'
                    : 'Sign in to continue building change together.'}
            </p>
          </div>

          {!isForgotting && !isResetting && (
            <div className="auth-mode-switch" role="tablist" aria-label="Account options">
              <button type="button" role="tab" aria-selected={!isRegistering} onClick={() => changeMode('login')}>
                Sign in
              </button>
              <button type="button" role="tab" aria-selected={isRegistering} onClick={() => changeMode('register')}>
                Create account
              </button>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegistering && (
              <label className="auth-field">
                <span>Your name</span>
                <span className="auth-input-wrap">
                  <UserRound size={17} aria-hidden="true" />
                  <input
                    autoComplete="name"
                    maxLength={150}
                    onChange={event => setName(event.target.value)}
                    placeholder="e.g. Alex Morgan"
                    required
                    value={name}
                  />
                </span>
              </label>
            )}
            {isRegistering && (
              <>
                <label className="auth-field">
                  <span>Date of birth</span>
                  <span className="auth-input-wrap">
                    <CalendarDays size={17} aria-hidden="true" />
                    <input
                      autoComplete="bday"
                      max={new Date().toISOString().slice(0, 10)}
                      onChange={event => setDateOfBirth(event.target.value)}
                      required
                      type="date"
                      value={dateOfBirth}
                    />
                  </span>
                </label>
                <label className="auth-field">
                  <span>Gender</span>
                  <span className="auth-input-wrap">
                    <UserRound size={17} aria-hidden="true" />
                    <select onChange={event => setGender(event.target.value)} required value={gender}>
                      <option disabled value="">Select your gender</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Non-binary">Non-binary</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </span>
                </label>
                <label className="auth-field">
                  <span>State / union territory</span>
                  <span className="auth-input-wrap">
                    <MapPin size={17} aria-hidden="true" />
                    <select onChange={event => setState(event.target.value)} required value={state}>
                      <option disabled value="">Select your state or UT</option>
                      {indianStatesAndTerritories.map(indianState => (
                        <option key={indianState} value={indianState}>{indianState}</option>
                      ))}
                    </select>
                  </span>
                </label>
                <label className="auth-field">
                  <span>Village</span>
                  <span className="auth-input-wrap">
                    <MapPin size={17} aria-hidden="true" />
                    <input
                      autoComplete="address-level2"
                      maxLength={150}
                      onChange={event => setVillage(event.target.value)}
                      placeholder="Enter your village"
                      required
                      value={village}
                    />
                  </span>
                </label>
              </>
            )}
            {!isResetting && (
              <label className="auth-field">
                <span>Email address</span>
                <span className="auth-input-wrap">
                  <Mail size={17} aria-hidden="true" />
                  <input
                    autoComplete="email"
                    onChange={event => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    required
                    type="email"
                    value={email}
                  />
                </span>
              </label>
            )}
            {!isForgotting && (
              <label className="auth-field">
                <span>{isResetting ? 'New password' : 'Password'}</span>
                <span className="auth-input-wrap">
                  <LockKeyhole size={17} aria-hidden="true" />
                  <input
                    autoComplete={isRegistering || isResetting ? 'new-password' : 'current-password'}
                    maxLength={128}
                    minLength={isRegistering || isResetting ? 8 : undefined}
                    onChange={event => setPassword(event.target.value)}
                    placeholder={isRegistering || isResetting ? 'At least 8 characters' : 'Enter your password'}
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                  />
                  <button
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="auth-password-toggle"
                    onClick={() => setShowPassword(value => !value)}
                    type="button"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </span>
              </label>
            )}
            {isResetting && (
              <label className="auth-field">
                <span>Confirm new password</span>
                <span className="auth-input-wrap">
                  <LockKeyhole size={17} aria-hidden="true" />
                  <input
                    autoComplete="new-password"
                    maxLength={128}
                    minLength={8}
                    onChange={event => setConfirmPassword(event.target.value)}
                    placeholder="Enter your new password again"
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                  />
                </span>
              </label>
            )}
            {!isRegistering && !isForgotting && !isResetting && (
              <button className="auth-text-button" onClick={() => changeMode('forgot')} type="button">
                Forgot password?
              </button>
            )}

            {error && <p className="auth-error" role="alert">{error}</p>}
            {notice && <p className="auth-notice" role="status">{notice}</p>}

            <button className="auth-submit" disabled={submitting} type="submit">
              <span>
                {submitting
                  ? 'Please wait…'
                  : isRegistering
                    ? 'Create account'
                    : isForgotting
                      ? 'Send reset link'
                      : isResetting
                        ? 'Reset password'
                        : 'Sign in'}
              </span>
              {!submitting && <ArrowRight size={18} />}
            </button>
          </form>

          {(isForgotting || isResetting) && (
            <button className="auth-text-button auth-back-button" onClick={() => changeMode('login')} type="button">
              Back to sign in
            </button>
          )}

          <p className="auth-privacy">
            <LockKeyhole size={14} />
            Your account details are protected and never shown publicly.
          </p>
        </div>
        <p className="auth-copyright">© 2026 SocioSolve System · Team GI2026030</p>
      </section>
    </main>
  );
}
