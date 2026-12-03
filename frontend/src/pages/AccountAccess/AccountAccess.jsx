import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import BrandMark from '../../components/BrandMark';
import './AccountAccess.css';

const PASSWORD_MIN_LENGTH = 8;

const productOptions = [
  {
    value: 'core-lock',
    title: 'Core Lock',
    description: 'Organise savings around a goal and a chosen period.',
  },
  {
    value: 'equity-core',
    title: 'Equity Core',
    description: 'Explore eligible Nigerian and international equities.',
  },
  {
    value: 'undecided',
    title: 'I’m still deciding',
    description: 'Learn about both before choosing.',
  },
];

const savingGoals = [
  'Emergency savings',
  'Rent or housing',
  'Education',
  'Business capital',
  'A major purchase',
  'I’m still exploring',
];

function AccountAccess() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isLogin = location.pathname === '/login';
  const isEmailVerification = location.pathname === '/verify-email';
  const isPasswordReset = location.pathname === '/reset-password';
  const isEmailChangeConfirmation = location.pathname === '/verify-email-change';
  const requestedProduct = searchParams.get('product');
  const [signupStep, setSignupStep] = useState(0);
  const [signupForm, setSignupForm] = useState({
    name: '',
    email: '',
    phone: '',
    promoCode: searchParams.get('ref') || '',
    goal: '',
    product: productOptions.some((option) => option.value === requestedProduct) ? requestedProduct : 'undecided',
    password: '',
  });
  const [notice, setNotice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState(location.state?.registeredEmail || '');
  const isForgotPassword = location.pathname === '/forgot-password';
  const [actionPassword, setActionPassword] = useState('');
  const [actionPasswordConfirmation, setActionPasswordConfirmation] = useState('');
  const isEmailAction = isEmailVerification || isPasswordReset || isEmailChangeConfirmation;
  const registrationNotice = isLogin && location.state?.accountCreated
    ? location.state.emailVerificationRequired
      ? 'Your account is ready. Check your email to verify your address before signing in.'
      : 'Your account is ready. Log in with your new account to continue.'
    : null;

  async function handleAccountAction(event) {
    event.preventDefault();
    setNotice(null);
    if (!event.currentTarget.reportValidity()) return;
    if (isPasswordReset && (actionPassword.length < PASSWORD_MIN_LENGTH || actionPassword !== actionPasswordConfirmation)) {
      setNotice({ type: 'error', message: 'Enter matching passwords with at least 8 characters.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = isForgotPassword
        ? 'password-reset/request'
        : isPasswordReset
          ? 'password-reset/confirm'
          : isEmailVerification
            ? 'verification/confirm'
            : 'email-change/confirm';
      const body = isForgotPassword
        ? { email: email.trim() }
        : isPasswordReset
          ? { token: searchParams.get('token'), newPassword: actionPassword }
          : { token: searchParams.get('token') };
      const response = await fetch(`/api/auth/email/${endpoint}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'We could not complete this request.');
      setNotice({ type: 'success', message: result.message || 'Your request was completed.' });
      if (isEmailChangeConfirmation) setTimeout(() => navigate('/login', { replace: true }), 1200);
    } catch (error) {
      setNotice({
        type: 'error',
        message: error instanceof TypeError
          ? 'Could not reach the server. Please try again in a moment.'
          : error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function resendVerification() {
    setIsSubmitting(true);
    setNotice(null);
    try {
      const response = await fetch('/api/auth/email/verification/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: signupForm.email || email }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'We could not send the verification email.');
      setNotice({ type: 'success', message: result.message || 'Verification email sent.' });
    } catch (error) {
      setNotice({
        type: 'error',
        message: error instanceof TypeError
          ? 'Could not reach the server. Please try again in a moment.'
          : error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setNotice(null);

    if (!event.currentTarget.reportValidity()) return;

    if (!isLogin && signupStep < 2) {
      setSignupStep((step) => step + 1);
      return;
    }

    setIsSubmitting(true);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const requestData = isLogin
      ? Object.fromEntries(formData.entries())
      : { ...signupForm, promoCode: signupForm.promoCode.trim().toUpperCase() };

    try {
      const response = await fetch(`/api/auth/${isLogin ? 'login' : 'register'}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData),
      });
      const result = await response.json();

      if (!response.ok) {
        setNotice({
          type: 'error',
          message: result.message || `We could not ${isLogin ? 'log you in' : 'create your account'}. Please try again.`,
          duplicateEmail: !isLogin && response.status === 409,
          accountEmail: signupForm.email,
        });
        return;
      }

      if (!isLogin) {
        navigate('/login', {
          state: {
            accountCreated: true,
            registeredEmail: signupForm.email,
            emailVerificationRequired: result.emailVerificationRequired === true,
          },
        });
        return;
      }

      navigate('/dashboard', { replace: true });
    } catch (error) {
      setNotice({
        type: 'error',
        message: error instanceof TypeError
          ? 'Could not reach the server. Please try again in a moment.'
          : error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="access-page">
      <header className="access-header">
        <Link className="access-brand" to="/" aria-label="Kalma Capital home">
          <BrandMark className="access-brand-mark" />
          <span><strong>KALMA CAPITAL</strong><small>Powered by GWIC · Grow with Core</small></span>
        </Link>
        <Link className="access-back" to="/">Back to home</Link>
      </header>

      <main className="access-layout">
        <section className="access-form-column">
          <div className="access-kicker">
            {isForgotPassword || isEmailAction ? 'ACCOUNT ACCESS' : isLogin ? 'WELCOME BACK' : 'YOUR FINANCIAL JOURNEY'}
          </div>
          <h1>
            {isEmailVerification
              ? 'Verify your email'
              : isPasswordReset
                ? 'Choose a new password'
                : isEmailChangeConfirmation
                  ? 'Confirm your new email'
                  : isForgotPassword
                    ? 'Password recovery'
                    : isLogin
                      ? 'Log in to Kalma Capital'
                      : 'Start with a stronger core.'}
          </h1>
          <p className="access-intro">
            {isEmailVerification
              ? 'Confirm your email address to help protect your account.'
              : isPasswordReset
                ? 'Set a new password to regain access to your account.'
                : isEmailChangeConfirmation
                  ? 'Confirm this change to update the email address on your account.'
                  : isForgotPassword
                    ? 'Enter the email address associated with your account and we’ll send recovery instructions if it matches.'
                    : isLogin
                      ? 'Access your Kalma Capital account and continue where you left off.'
                      : 'Create your profile, tell us what you’re working toward, and explore the products that may fit your plans.'}
          </p>

          {!isLogin && !isForgotPassword && !isEmailAction && (
            <ol aria-label={`Signup step ${signupStep + 1} of 3`} className="access-steps">
              {['Profile', 'Choose', 'Review'].map((step, index) => (
                <li className={index === signupStep ? 'is-current' : index < signupStep ? 'is-complete' : ''} key={step}>
                  <span>{index < signupStep ? '✓' : `0${index + 1}`}</span>{step}
                </li>
              ))}
            </ol>
          )}
            {!isLogin && !isForgotPassword && !isEmailAction && (
              <p aria-live="polite" className="signup-step-intro">
                {[
                  'Start with your legal name and contact details.',
                  'Choose a goal and what you would like to explore.',
                  'Check your details, then set a password.',
                ][signupStep]}
              </p>
            )}

            {isForgotPassword || isEmailAction ? (
              <form className="access-form" noValidate onSubmit={handleAccountAction}>
                {isForgotPassword && (
                  <>
                    <label className="field-label" htmlFor="recovery-email">Email address</label>
                    <input
                      className="access-input"
                      autoComplete="email"
                      id="recovery-email"
                      onChange={(event) => setEmail(event.target.value)}
                      required
                      type="email"
                      value={email}
                    />
                  </>
                )}
                {isPasswordReset && (
                  <>
                    <label className="field-label" htmlFor="reset-password">New password</label>
                    <input
                      className="access-input"
                      autoComplete="new-password"
                      id="reset-password"
                      minLength={PASSWORD_MIN_LENGTH}
                      onChange={(event) => setActionPassword(event.target.value)}
                      required
                      type="password"
                      value={actionPassword}
                    />
                    <label className="field-label" htmlFor="reset-password-confirmation">Confirm new password</label>
                    <input
                      className="access-input"
                      autoComplete="new-password"
                      id="reset-password-confirmation"
                      minLength={PASSWORD_MIN_LENGTH}
                      onChange={(event) => setActionPasswordConfirmation(event.target.value)}
                      required
                      type="password"
                      value={actionPasswordConfirmation}
                    />
                  </>
                )}
                {isEmailAction && !searchParams.get('token') && (
                  <p className="form-status is-error" role="alert">
                    This link is missing its security token. Open the complete link from your email.
                  </p>
                )}
                <button
                  aria-busy={isSubmitting}
                  className="access-submit"
                  disabled={isSubmitting || (isEmailAction && !searchParams.get('token'))}
                  type="submit"
                >
                  {isSubmitting
                    ? 'Please wait…'
                    : isForgotPassword
                      ? 'Send recovery link'
                      : isPasswordReset
                        ? 'Reset password'
                        : isEmailVerification
                          ? 'Verify email'
                          : 'Confirm email change'}
                </button>
                {notice && (
                  <p className={`form-status is-${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
                    {notice.message}
                  </p>
                )}
              </form>
            ) : <form className="access-form" noValidate onSubmit={handleSubmit}>
            {(!isLogin && signupStep === 0) && (
              <>
                <label className="field-label" htmlFor="full-name">Full name</label>
                <input className="access-input" autoComplete="name" id="full-name" maxLength="100" minLength="2" name="name" onChange={(event) => setSignupForm((current) => ({ ...current, name: event.target.value }))} placeholder="Your full legal name" required value={signupForm.name} />
                <small className="access-help-text">Enter your full legal name exactly as it appears on your bank account and NIN records. Your account name can’t be edited later, and bank withdrawals require the bank name to match.</small>
              </>
            )}

            {(isLogin || (!isLogin && signupStep === 0)) && <>
              <label className="field-label" htmlFor="email">Email address</label>
              <input
                className="access-input"
                autoComplete={isLogin ? 'username' : 'email'}
                defaultValue={isLogin ? email : undefined}
                id="email"
                key={`${location.key}-email`}
                name="email"
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (!isLogin) setSignupForm((current) => ({ ...current, email: event.target.value }));
                }}
                placeholder="you@example.com"
                required
                type="email"
              />
            </>}

            {!isLogin && signupStep === 0 && (
              <>
                <label className="field-label" htmlFor="phone">Phone number <span>(optional)</span></label>
                <input className="access-input" autoComplete="tel" id="phone" maxLength="32" name="phone" onChange={(event) => setSignupForm((current) => ({ ...current, phone: event.target.value }))} placeholder="+234 800 000 0000" type="tel" value={signupForm.phone} />
                <label className="field-label" htmlFor="promo-code">Partner promo code <span>(optional)</span></label>
                <input
                  className="access-input"
                  autoComplete="off"
                  id="promo-code"
                  maxLength="24"
                  name="promoCode"
                  onChange={(event) => setSignupForm((current) => ({ ...current, promoCode: event.target.value.toUpperCase() }))}
                  placeholder="Enter a partner code"
                  value={signupForm.promoCode}
                />
                <small className="access-help-text">Have a Kalma Connect partner’s code? Add it to connect your account to their referral.</small>
              </>
            )}

            {!isLogin && signupStep === 1 && (
              <>
                <label className="field-label" htmlFor="goal">What are you planning for?</label>
                <select className="access-input" id="goal" name="goal" onChange={(event) => setSignupForm((current) => ({ ...current, goal: event.target.value }))} required value={signupForm.goal}>
                  <option disabled value="">Choose a goal</option>
                  {savingGoals.map((goal) => <option key={goal} value={goal}>{goal}</option>)}
                </select>

                <fieldset className="product-fieldset">
                  <legend>What would you like to explore first?</legend>
                  <div className="product-options">
                    {productOptions.map((option) => (
                      <label className={`product-choice ${signupForm.product === option.value ? 'is-selected' : ''}`} key={option.value}>
                        <input
                          checked={signupForm.product === option.value}
                          name="product"
                          onChange={() => {
                            setSignupForm((current) => ({ ...current, product: option.value }));
                          }}
                          type="radio"
                          value={option.value}
                        />
                        <span className="product-choice-copy">
                          <strong>{option.title}</strong>
                          <small>{option.description}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </>
            )}

            {!isLogin && signupStep === 2 && (
              <section aria-label="Review your account choices" className="signup-review">
                <h2>Review your details</h2>
                <dl>
                  <div><dt>Full name</dt><dd>{signupForm.name}</dd></div>
                  <div><dt>Email</dt><dd>{signupForm.email}</dd></div>
                  <div><dt>Goal</dt><dd>{signupForm.goal}</dd></div>
                  <div><dt>Explore</dt><dd>{productOptions.find((option) => option.value === signupForm.product)?.title}</dd></div>
                  {signupForm.promoCode && <div><dt>Partner code</dt><dd>{signupForm.promoCode}</dd></div>}
                </dl>
                <button className="signup-edit-link" onClick={() => setSignupStep(0)} type="button">Edit profile</button>
                <button className="signup-edit-link" onClick={() => setSignupStep(1)} type="button">Edit choices</button>
              </section>
            )}

            {(isLogin || signupStep === 2) && <>
              <div className="password-label-row">
              <label className="field-label" htmlFor="password">Password</label>
              {isLogin && (
                <Link
                  className="forgot-password-link"
                  to="/forgot-password"
                  state={email ? { registeredEmail: email } : undefined}
                >
                  Forgot password?
                </Link>
              )}
              </div>
              <div className="password-input-wrap">
                <input
                  className="access-input"
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  autoFocus={isLogin && Boolean(location.state?.accountCreated)}
                  id="password"
                  minLength={PASSWORD_MIN_LENGTH}
                  name="password"
                  onChange={(event) => {
                    if (!isLogin) setSignupForm((current) => ({ ...current, password: event.target.value }));
                  }}
                  placeholder={isLogin ? 'Enter your password' : `At least ${PASSWORD_MIN_LENGTH} characters`}
                  required
                  type={showPassword ? 'text' : 'password'}
                  aria-describedby={!isLogin ? 'password-requirement' : undefined}
                  value={isLogin ? undefined : signupForm.password}
                />
                <button
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="password-visibility"
                  onClick={() => setShowPassword((visible) => !visible)}
                  type="button"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {!isLogin && (
                <p className="password-requirement" id="password-requirement">
                  Use at least {PASSWORD_MIN_LENGTH} characters.
                </p>
              )}
            </>}

            {isLogin || signupStep === 2 ? (
              <button aria-busy={isSubmitting} className="access-submit" disabled={isSubmitting} type="submit">
                {isSubmitting && <span aria-hidden="true" className="access-spinner" />}
                <span>{isSubmitting ? (isLogin ? 'Logging in…' : 'Creating account…') : isLogin ? 'Log In' : 'Create account'}</span>
                {!isSubmitting && <span aria-hidden="true">→</span>}
              </button>
            ) : (
              <div className="signup-navigation">
                {signupStep > 0 && <button className="signup-back" onClick={() => setSignupStep((step) => step - 1)} type="button">Back</button>}
                <button className="access-submit" type="submit">Continue <span aria-hidden="true">→</span></button>
              </div>
            )}

            {(registrationNotice || notice) && (
              <p className={`form-status is-${notice?.type || 'success'}`} role={notice?.type === 'error' ? 'alert' : 'status'}>
                {notice?.message || registrationNotice}
                {notice?.duplicateEmail && (
                  <>
                    {' '}
                    <Link
                      className="status-action"
                      to="/login"
                      state={{ registeredEmail: notice.accountEmail?.trim() || email.trim() }}
                    >
                      Go to login
                    </Link>
                  </>
                )}
              </p>
            )}
            {registrationNotice && location.state?.emailVerificationRequired && (
              <button className="signup-edit-link" disabled={isSubmitting} onClick={() => void resendVerification()} type="button">
                Resend verification email
              </button>
            )}
          </form>}

          <p className="access-switch">
            {isForgotPassword
              ? 'Remember your password?'
              : isLogin
                ? 'New to Kalma Capital?'
                : 'Already have an account?'}{' '}
            <Link to={isForgotPassword || !isLogin ? '/login' : '/get-started'}>
              {isForgotPassword ? 'Log in' : isLogin ? 'Create an account' : 'Log in'}
            </Link>
          </p>
        </section>

        <aside className="access-aside">
          <span className="aside-eyebrow">POWERED BY GWIC · GROW WITH CORE</span>
          <h2>Saving and investing, with more intention.</h2>
          <p>Start by understanding the two proposed product paths. You can review the terms and risks before making any financial decision.</p>

          <div className="aside-product">
            <span className="aside-number">01</span>
            <div><h3>Core Lock</h3><p>Structured savings for goals and chosen time periods.</p></div>
          </div>
          <div className="aside-product">
            <span className="aside-number">02</span>
            <div><h3>Equity Core</h3><p>Explore eligible stock investments and understand market risk.</p></div>
          </div>

          <p className="access-disclaimer">
            Product availability depends on the final partners and operating structure. Investments can lose value; returns and principal are not guaranteed.
          </p>
        </aside>
      </main>
    </div>
  );
}

export default AccountAccess;