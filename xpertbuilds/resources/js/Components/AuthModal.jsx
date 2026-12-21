import React, { useEffect, useRef, useState } from 'react';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { Link, router } from '@inertiajs/react';
import axios from 'axios';

const COUNTRY_CODES = [
    { value: '+92', label: '+92 PK', placeholder: '3001234567', maxLength: 11 },
    { value: '+971', label: '+971 UAE', placeholder: '501234567', maxLength: 10 },
];

export function syncMainSiteSession(bridgeUrl) {
    if (!bridgeUrl) return;
    try {
        const img = new Image();
        img.style.display = 'none';
        img.src = bridgeUrl;
    } catch {
        // Ignore bridge errors; local login has already succeeded
    }
}

export default function AuthModal({ isOpen, onClose, initialMode = 'login' }) {
    // Steps:
    // login-choice | login-email | login-phone
    // register-choice | register-email | register-phone
    // verify-email | verify-phone
    // forgot
    const [step, setStep] = useState(initialMode === 'register' ? 'register-choice' : 'login-choice');
    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [countryCode, setCountryCode] = useState('+92');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(true);
    const [showPassword, setShowPassword] = useState(false);

    const [emailCode, setEmailCode] = useState('');
    const [phoneOtp, setPhoneOtp] = useState('');
    const [forgotSent, setForgotSent] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [debugCode, setDebugCode] = useState('');
    const [lockoutSeconds, setLockoutSeconds] = useState(0);

    const [resendTimer, setResendTimer] = useState(0);
    const otpRefs = useRef([]);

    useEffect(() => {
        if (isOpen) {
            setStep(initialMode === 'register' ? 'register-choice' : 'login-choice');
            setError('');
            setInfo('');
            setDebugCode('');
            setShowPassword(false);
            setLockoutSeconds(0);
            setForgotSent(false);
        }
    }, [isOpen, initialMode]);

    useEffect(() => {
        if (lockoutSeconds <= 0) return undefined;
        const timer = setInterval(() => {
            setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
        }, 1000);
        return () => clearInterval(timer);
    }, [lockoutSeconds]);

    useEffect(() => {
        if (resendTimer <= 0) return undefined;
        const timer = setInterval(() => {
            setResendTimer((prev) => (prev <= 1 ? 0 : prev - 1));
        }, 1000);
        return () => clearInterval(timer);
    }, [resendTimer]);

    const goToStep = (nextStep) => {
        setStep(nextStep);
        setError('');
        setInfo('');
        setDebugCode('');
        setShowPassword(false);
        setLockoutSeconds(0);
        if (nextStep !== 'forgot') {
            setForgotSent(false);
        }
    };

    const startResendCountdown = () => {
        setResendTimer(60);
    };

    const extractError = (err) => {
        const data = err?.response?.data;
        if (data?.errors) {
            const first = Object.values(data.errors)[0];
            return Array.isArray(first) ? first[0] : String(first);
        }
        return data?.message || 'Something went wrong. Please try again.';
    };

    const selectedCountry = COUNTRY_CODES.find((c) => c.value === countryCode) || COUNTRY_CODES[0];

    const handlePhoneChange = (val) => {
        const digits = val.replace(/\D/g, '').slice(0, selectedCountry.maxLength);
        setPhone(digits);
    };

    const validatePhoneForCountry = (digits) => {
        const clean = (digits || '').replace(/\D/g, '');
        if (!clean) return 'Phone number is required.';
        if (countryCode === '+92') {
            const stripped = clean.replace(/^0+/, '');
            if (clean.length < 10 || clean.length > 11 || stripped.length !== 10) {
                return 'Please enter a valid Pakistan number (e.g. 3001234567 or 03001234567).';
            }
        } else if (countryCode === '+971') {
            const stripped = clean.replace(/^0+/, '');
            if (clean.length < 9 || clean.length > 10 || stripped.length !== 9) {
                return 'Please enter a valid UAE number (e.g. 501234567 or 0501234567).';
            }
        }
        return '';
    };

    const formatPhone = (digits) => {
        const clean = (digits || '').replace(/\D/g, '').replace(/^0+/, '');
        return clean ? `${countryCode}${clean}` : '';
    };

    const handleLogin = async (e, loginVia) => {
        e.preventDefault();
        if (lockoutSeconds > 0) return;
        setError('');
        setInfo('');
        setDebugCode('');

        if (loginVia === 'phone') {
            const phoneErr = validatePhoneForCountry(phone);
            if (phoneErr) {
                setError(phoneErr);
                return;
            }
        }

        setLoading(true);
        const identifier = loginVia === 'phone' ? formatPhone(phone) : email;
        try {
            const { data } = await axios.post('/auth/login', {
                email: identifier,
                password,
                remember: rememberMe,
                return_to: window.location.href,
            });

            if (data?.requires_verification) {
                if (data.verification_channel === 'phone') {
                    setPhone(data.phone || identifier);
                    setPhoneOtp('');
                    setStep('verify-phone');
                    startResendCountdown();
                    if (data.debug_otp) setDebugCode(String(data.debug_otp));
                } else {
                    setEmail(data.email || identifier);
                    setEmailCode('');
                    setStep('verify-email');
                    startResendCountdown();
                    if (data.debug_verification_code) setDebugCode(String(data.debug_verification_code));
                }
                setInfo(data.message || 'Please complete verification to continue.');
                return;
            }

            syncMainSiteSession(data.session_bridge_url);
            onClose();
            if (data?.redirect_to) {
                router.visit(data.redirect_to);
            } else {
                router.reload({ only: ['auth', 'sso'] });
            }
        } catch (err) {
            const retryAfter = Number(err?.response?.data?.retry_after || 0);
            if (err?.response?.status === 429 && retryAfter > 0) {
                setLockoutSeconds(retryAfter);
            } else {
                setError(extractError(err));
            }
        } finally {
            setLoading(false);
        }
    };

    const handleRegister = async (e, registerVia) => {
        e.preventDefault();
        setError('');
        setDebugCode('');

        if (registerVia === 'phone' || phone.trim() !== '') {
            const phoneErr = validatePhoneForCountry(phone);
            if (phoneErr) {
                setError(phoneErr);
                return;
            }
        }

        setLoading(true);
        const formattedPhone = formatPhone(phone);
        try {
            const { data } = await axios.post('/auth/register', {
                register_via: registerVia,
                name,
                email: email || null,
                phone: formattedPhone || null,
                password,
                return_to: window.location.href,
            });
            if (registerVia === 'phone') {
                setPhone(data?.phone || formattedPhone);
                setStep('verify-phone');
                setPhoneOtp('');
                startResendCountdown();
                if (data?.debug_otp) {
                    setDebugCode(String(data.debug_otp));
                    setInfo('Account created! Enter the phone OTP shown below (local mode).');
                } else {
                    setInfo('Account created! Please check your phone for the 6-digit OTP.');
                }
            } else {
                setStep('verify-email');
                setEmailCode('');
                startResendCountdown();
                if (data?.debug_verification_code) {
                    setDebugCode(String(data.debug_verification_code));
                    setInfo('Account created! Enter the email code shown below (local mode).');
                } else {
                    setInfo('Account created! Please check your email for the 6-digit verification code.');
                }
            }
        } catch (err) {
            setError(extractError(err));
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyEmail = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const { data } = await axios.post('/auth/verify-email', {
                email,
                code: emailCode,
                return_to: window.location.href,
            });
            syncMainSiteSession(data.session_bridge_url);
            onClose();
            if (data?.redirect_to) {
                router.visit(data.redirect_to);
            } else {
                router.reload({ only: ['auth', 'sso'] });
            }
        } catch (err) {
            setError(extractError(err));
        } finally {
            setLoading(false);
        }
    };

    const handleResendEmailCode = async () => {
        if (resendTimer > 0) return;
        setLoading(true);
        setError('');
        setInfo('');
        setDebugCode('');
        try {
            const { data } = await axios.post('/auth/resend-email-code', { email });
            if (data?.debug_verification_code) {
                setDebugCode(String(data.debug_verification_code));
            }
            setInfo(data?.message || 'Verification code sent.');
            startResendCountdown();
        } catch (err) {
            setError(extractError(err));
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyPhone = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const { data } = await axios.post('/auth/verify-phone', {
                phone,
                otp: phoneOtp,
                return_to: window.location.href,
            });
            syncMainSiteSession(data.session_bridge_url);
            onClose();
            if (data?.redirect_to) {
                router.visit(data.redirect_to);
            } else {
                router.reload({ only: ['auth', 'sso'] });
            }
        } catch (err) {
            setError(extractError(err));
        } finally {
            setLoading(false);
        }
    };

    const handleResendPhoneOtp = async () => {
        if (resendTimer > 0) return;
        setLoading(true);
        setError('');
        setInfo('');
        setDebugCode('');
        try {
            const { data } = await axios.post('/auth/resend-phone-otp', { phone });
            if (data?.debug_otp) {
                setDebugCode(String(data.debug_otp));
            }
            setInfo(data?.message || 'OTP sent.');
            startResendCountdown();
        } catch (err) {
            setError(extractError(err));
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setInfo('');
        try {
            await axios.post('/auth/forgot-password', { email });
            setForgotSent(true);
        } catch (err) {
            setError(extractError(err));
        } finally {
            setLoading(false);
        }
    };

    // 6-digit OTP box helpers (shared between verify-email and verify-phone)
    const updateOtpValue = (currentVal, setter, index, raw) => {
        const cleaned = (raw || '').replace(/\D/g, '');
        if (!cleaned) {
            const arr = (currentVal || '').padEnd(6, ' ').split('');
            arr[index] = ' ';
            setter(arr.join('').trimEnd().replace(/\s/g, ''));
            return;
        }
        if (cleaned.length > 1) {
            const pasted = cleaned.slice(0, 6);
            setter(pasted);
            const focusIdx = Math.min(pasted.length - 1, 5);
            otpRefs.current[focusIdx]?.focus();
            return;
        }
        const chars = Array.from({ length: 6 }, (_, i) => (currentVal || '')[i] || '');
        chars[index] = cleaned;
        setter(chars.join(''));
        if (index < 5) {
            otpRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpKeyDown = (currentVal, setter, index, e) => {
        if (e.key !== 'Backspace') return;
        const chars = Array.from({ length: 6 }, (_, i) => (currentVal || '')[i] || '');
        if (chars[index]) {
            chars[index] = '';
            setter(chars.join(''));
        } else if (index > 0) {
            chars[index - 1] = '';
            setter(chars.join(''));
            otpRefs.current[index - 1]?.focus();
        }
    };

    const inputClass =
        'w-full h-[58px] rounded-[12px] border border-[#FAFAFA] bg-[#FAFAFA] px-5 text-[16px] font-semibold text-[#23262F] placeholder:text-[#9CA3AF] placeholder:font-medium shadow-[0_12px_32px_rgba(0,0,0,0.08)] focus:border-[#43ACE9] focus:bg-white focus:outline-none transition-colors';

    const choiceBtnClass =
        'relative flex w-full h-[60px] items-center justify-center rounded-[12px] border border-[#FAFAFA] bg-[#FAFAFA] px-5 text-[16px] font-semibold text-[#23262F] shadow-[0_12px_32px_rgba(0,0,0,0.08)] hover:bg-slate-50 transition-all cursor-pointer';

    const primaryBtnClass =
        'w-full h-[56px] rounded-[12px] bg-[#23262F] text-[16px] font-semibold text-white hover:bg-[#16181e] disabled:opacity-50 disabled:cursor-not-allowed transition-opacity cursor-pointer';

    const renderPasswordToggle = () => (
        <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400 hover:text-[#23262F] cursor-pointer"
        >
            {showPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.584 10.587a2 2 0 002.828 2.829M9.363 5.365A9.466 9.466 0 0112 5c7 0 10 7 10 7a13.16 13.16 0 01-1.67 2.688M6.61 6.61A13.526 13.526 0 002 12s3 7 10 7a9.74 9.74 0 005.39-1.61" />
                </svg>
            ) : (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
            )}
        </button>
    );

    const renderStepHeader = (title, onBack) => (
        <div className="relative flex min-h-[32px] items-center justify-center border-b border-[#EDEDED] pb-4 mb-7 px-10">
            {onBack && (
                <button
                    type="button"
                    onClick={onBack}
                    aria-label="Back"
                    className="absolute left-0 top-[16px] -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-[#EDEDED] text-[#23262F] hover:bg-slate-200 transition-colors cursor-pointer"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-4 w-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
            )}
            <DialogTitle className="text-[22px] sm:text-[24px] leading-8 font-bold text-[#23262F] text-center">
                {title}
            </DialogTitle>
        </div>
    );

    const renderAlerts = () => (
        <>
            {(error || ((step === 'login-email' || step === 'login-phone') && lockoutSeconds > 0)) && (
                <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">
                    {lockoutSeconds > 0
                        ? `Too many login attempts. Please try again in ${lockoutSeconds} seconds.`
                        : error}
                </div>
            )}
            {info && (
                <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-700">
                    {info}
                </div>
            )}
            {debugCode && (
                <div className="mb-4 rounded-xl bg-amber-50 border border-amber-300 px-4 py-2.5 text-sm text-amber-900 flex items-center justify-between gap-3">
                    <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                            Local Test Code (IS_ON_LOCAL)
                        </div>
                        <div className="font-mono text-base font-bold tracking-widest">{debugCode}</div>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            if (step === 'verify-email') setEmailCode(debugCode);
                            if (step === 'verify-phone') setPhoneOtp(debugCode);
                        }}
                        className="rounded-lg bg-amber-200/80 hover:bg-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-950 cursor-pointer"
                    >
                        Auto-Fill
                    </button>
                </div>
            )}
        </>
    );

    const googleHref = `/auth/google?return_to=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '/')}`;
    const isOtpScreen = step === 'verify-email' || step === 'verify-phone';

    return (
        <Dialog open={isOpen} onClose={onClose} className="relative z-50">
            <div className="fixed inset-0 bg-black/60 backdrop-blur-[1px]" aria-hidden="true" />
            <div className="fixed inset-0 overflow-y-auto">
                <div className="flex min-h-full items-center justify-center p-4">
                    <DialogPanel
                        className={`relative w-full rounded-[12px] bg-white p-6 sm:p-8 shadow-[0_24px_80px_rgba(0,0,0,0.22)] ${
                            isOtpScreen ? 'max-w-[520px]' : 'max-w-[580px]'
                        }`}
                    >
                        {/* Close button matching xpertbid-v2 */}
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close modal"
                            className="absolute right-6 top-6 sm:right-8 sm:top-8 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#EDEDED] text-[#23262F] hover:bg-slate-200 transition-colors cursor-pointer"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-3.5 w-3.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>

                        {/* 1. LOGIN CHOICE SCREEN */}
                        {step === 'login-choice' && (
                            <div className="text-center pt-1">
                                <DialogTitle className="text-[24px] font-bold text-[#23262F] mb-7">
                                    Login or Sign up
                                </DialogTitle>

                                <div className="space-y-4">
                                    <button
                                        type="button"
                                        onClick={() => goToStep('login-phone')}
                                        className={choiceBtnClass}
                                    >
                                        <img src="/assets/images/MobileLogo.svg" alt="Phone" className="w-5 h-5 absolute left-5" />
                                        <span>Continue with Phone</span>
                                    </button>

                                    <a href={googleHref} className={choiceBtnClass}>
                                        <img src="/assets/images/googleLogo.svg" alt="Google" className="w-5 h-5 absolute left-5" />
                                        <span>Continue with Google</span>
                                    </a>

                                    <button
                                        type="button"
                                        onClick={() => goToStep('login-email')}
                                        className={choiceBtnClass}
                                    >
                                        <img src="/assets/images/smsLogo.svg" alt="Email" className="w-5 h-5 absolute left-5" />
                                        <span>Continue with Email</span>
                                    </button>
                                </div>

                                <p className="text-left text-xs text-slate-500 mt-6 mb-4 leading-relaxed">
                                    By continuing, you agree to XpertBid&apos;s{' '}
                                    <Link href="/terms" className="text-[#43ACE9] underline" onClick={onClose}>
                                        Terms of Service
                                    </Link>{' '}
                                    and{' '}
                                    <Link href="/privacy-policy" className="text-[#43ACE9] underline" onClick={onClose}>
                                        Privacy Policy
                                    </Link>
                                    .
                                </p>

                                <div className="text-center text-sm text-slate-500 pt-2 border-t border-slate-100">
                                    Don&apos;t have an account?{' '}
                                    <button
                                        type="button"
                                        onClick={() => goToStep('register-choice')}
                                        className="font-bold text-[#23262F] underline hover:text-black cursor-pointer"
                                    >
                                        Sign Up
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* 2. LOGIN WITH EMAIL */}
                        {step === 'login-email' && (
                            <div>
                                {renderStepHeader('Login with Email', () => goToStep('login-choice'))}
                                {renderAlerts()}

                                <form onSubmit={(e) => handleLogin(e, 'email')} className="space-y-4">
                                    <div>
                                        <input
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="Enter your email"
                                            className={inputClass}
                                        />
                                    </div>

                                    <div className="relative">
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            required
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="Enter your password"
                                            className={`${inputClass} pr-12`}
                                        />
                                        {renderPasswordToggle()}
                                    </div>

                                    <div className="flex items-center justify-between pt-1 pb-2">
                                        <label className="inline-flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={rememberMe}
                                                onChange={(e) => setRememberMe(e.target.checked)}
                                                className="h-4 w-4 rounded border-slate-300 text-[#23262F] focus:ring-[#23262F]"
                                            />
                                            <span>Remember me</span>
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => goToStep('forgot')}
                                            className="text-sm font-bold text-[#23262F] hover:underline cursor-pointer"
                                        >
                                            Forgot password?
                                        </button>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading || lockoutSeconds > 0}
                                        className={primaryBtnClass}
                                    >
                                        {lockoutSeconds > 0
                                            ? `Try again in ${lockoutSeconds}s`
                                            : loading
                                                ? 'Logging in...'
                                                : 'Continue'}
                                    </button>
                                </form>
                            </div>
                        )}

                        {/* 3. LOGIN WITH PHONE */}
                        {step === 'login-phone' && (
                            <div>
                                {renderStepHeader('Login with Phone', () => goToStep('login-choice'))}
                                {renderAlerts()}

                                <form onSubmit={(e) => handleLogin(e, 'phone')} className="space-y-4">
                                    <div>
                                        <select
                                            value={countryCode}
                                            onChange={(e) => setCountryCode(e.target.value)}
                                            className={inputClass}
                                        >
                                            {COUNTRY_CODES.map((c) => (
                                                <option key={c.value} value={c.value}>{c.label}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <input
                                            type="tel"
                                            required
                                            maxLength={selectedCountry.maxLength}
                                            value={phone}
                                            onChange={(e) => handlePhoneChange(e.target.value)}
                                            placeholder={`Enter phone number (${selectedCountry.placeholder})`}
                                            className={inputClass}
                                        />
                                    </div>

                                    <div className="relative">
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            required
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="Enter your password"
                                            className={`${inputClass} pr-12`}
                                        />
                                        {renderPasswordToggle()}
                                    </div>

                                    <div className="flex justify-end">
                                        <button
                                            type="button"
                                            onClick={() => goToStep('forgot')}
                                            className="text-sm font-bold text-[#23262F] hover:underline cursor-pointer"
                                        >
                                            Forgot password?
                                        </button>
                                    </div>

                                    <p className="text-xs text-slate-500">
                                        Enter your registered phone number and password to sign in.
                                    </p>

                                    <button
                                        type="submit"
                                        disabled={loading || lockoutSeconds > 0}
                                        className={primaryBtnClass}
                                    >
                                        {lockoutSeconds > 0
                                            ? `Try again in ${lockoutSeconds}s`
                                            : loading
                                                ? 'Logging in...'
                                                : 'Login'}
                                    </button>
                                </form>
                            </div>
                        )}

                        {/* 4. REGISTER CHOICE SCREEN (Select how to register) */}
                        {step === 'register-choice' && (
                            <div className="text-center pt-1">
                                <DialogTitle className="text-[26px] font-bold text-[#23262F] mb-7 text-center">
                                    Sign Up
                                </DialogTitle>

                                <div className="space-y-4">
                                    <a href={googleHref} className={choiceBtnClass}>
                                        <img src="/assets/images/googleLogo.svg" alt="Google" className="w-5 h-5 absolute left-5" />
                                        <span>Continue with Google</span>
                                    </a>

                                    <button
                                        type="button"
                                        onClick={() => goToStep('register-email')}
                                        className={choiceBtnClass}
                                    >
                                        <img src="/assets/images/smsLogo.svg" alt="Email" className="w-5 h-5 absolute left-5" />
                                        <span>Sign up with Email</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => goToStep('register-phone')}
                                        className={choiceBtnClass}
                                    >
                                        <img src="/assets/images/MobileLogo.svg" alt="Phone" className="w-5 h-5 absolute left-5" />
                                        <span>Sign up with Phone</span>
                                    </button>
                                </div>

                                <p className="text-left text-xs text-slate-500 mt-6 mb-4 leading-relaxed">
                                    By continuing, you agree to XpertBid&apos;s{' '}
                                    <Link href="/terms" className="text-[#43ACE9] underline" onClick={onClose}>
                                        Terms of Service
                                    </Link>{' '}
                                    and{' '}
                                    <Link href="/privacy-policy" className="text-[#43ACE9] underline" onClick={onClose}>
                                        Privacy Policy
                                    </Link>
                                    .
                                </p>

                                <div className="text-center text-sm text-slate-500 pt-2 border-t border-slate-100">
                                    Already have an account?{' '}
                                    <button
                                        type="button"
                                        onClick={() => goToStep('login-choice')}
                                        className="font-bold text-[#23262F] underline hover:text-black cursor-pointer"
                                    >
                                        Login
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* 5. REGISTER WITH EMAIL */}
                        {step === 'register-email' && (
                            <div>
                                {renderStepHeader('Sign up with Email', () => goToStep('register-choice'))}
                                {renderAlerts()}

                                <form onSubmit={(e) => handleRegister(e, 'email')} className="space-y-4">
                                    <div>
                                        <input
                                            type="text"
                                            required
                                            value={name}
                                            onChange={(e) => setName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))}
                                            placeholder="Enter your name"
                                            className={inputClass}
                                        />
                                    </div>

                                    <div>
                                        <input
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="Enter your email"
                                            className={inputClass}
                                        />
                                    </div>

                                    <div className="flex gap-2">
                                        <select
                                            value={countryCode}
                                            onChange={(e) => setCountryCode(e.target.value)}
                                            className="h-[58px] rounded-[12px] border border-[#FAFAFA] bg-[#FAFAFA] px-3 text-[15px] font-semibold text-[#23262F] shadow-[0_12px_32px_rgba(0,0,0,0.08)] focus:border-[#43ACE9] focus:outline-none"
                                        >
                                            {COUNTRY_CODES.map((c) => (
                                                <option key={c.value} value={c.value}>{c.label}</option>
                                            ))}
                                        </select>
                                        <input
                                            type="tel"
                                            maxLength={selectedCountry.maxLength}
                                            value={phone}
                                            onChange={(e) => handlePhoneChange(e.target.value)}
                                            placeholder="Phone number (optional)"
                                            className={inputClass}
                                        />
                                    </div>

                                    <div className="relative">
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            required
                                            minLength={8}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="Create password (min 8 chars)"
                                            className={`${inputClass} pr-12`}
                                        />
                                        {renderPasswordToggle()}
                                    </div>

                                    <button type="submit" disabled={loading} className={`${primaryBtnClass} mt-2`}>
                                        {loading ? 'Creating account...' : 'Continue'}
                                    </button>
                                </form>

                                <div className="text-center mt-4 text-sm text-slate-500">
                                    Already have an account?{' '}
                                    <button
                                        type="button"
                                        onClick={() => goToStep('login-choice')}
                                        className="font-bold text-[#23262F] underline hover:text-black cursor-pointer"
                                    >
                                        Login
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* 6. REGISTER WITH PHONE */}
                        {step === 'register-phone' && (
                            <div>
                                {renderStepHeader('Sign up with Phone', () => goToStep('register-choice'))}
                                {renderAlerts()}

                                <form onSubmit={(e) => handleRegister(e, 'phone')} className="space-y-4">
                                    <div>
                                        <input
                                            type="text"
                                            required
                                            value={name}
                                            onChange={(e) => setName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))}
                                            placeholder="Enter your name"
                                            className={inputClass}
                                        />
                                    </div>

                                    <div className="flex gap-2">
                                        <select
                                            value={countryCode}
                                            onChange={(e) => setCountryCode(e.target.value)}
                                            className="h-[58px] rounded-[12px] border border-[#FAFAFA] bg-[#FAFAFA] px-3 text-[15px] font-semibold text-[#23262F] shadow-[0_12px_32px_rgba(0,0,0,0.08)] focus:border-[#43ACE9] focus:outline-none"
                                        >
                                            {COUNTRY_CODES.map((c) => (
                                                <option key={c.value} value={c.value}>{c.label}</option>
                                            ))}
                                        </select>
                                        <input
                                            type="tel"
                                            required
                                            maxLength={selectedCountry.maxLength}
                                            value={phone}
                                            onChange={(e) => handlePhoneChange(e.target.value)}
                                            placeholder={`Phone (${selectedCountry.placeholder})`}
                                            className={inputClass}
                                        />
                                    </div>

                                    <div>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="Enter email (optional)"
                                            className={inputClass}
                                        />
                                    </div>

                                    <div className="relative">
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            required
                                            minLength={8}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="Create password (min 8 chars)"
                                            className={`${inputClass} pr-12`}
                                        />
                                        {renderPasswordToggle()}
                                    </div>

                                    <button type="submit" disabled={loading} className={`${primaryBtnClass} mt-2`}>
                                        {loading ? 'Sending...' : 'Send OTP'}
                                    </button>
                                </form>

                                <div className="text-center mt-4 text-sm text-slate-500">
                                    Already have an account?{' '}
                                    <button
                                        type="button"
                                        onClick={() => goToStep('login-choice')}
                                        className="font-bold text-[#23262F] underline hover:text-black cursor-pointer"
                                    >
                                        Login
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* 7. VERIFY EMAIL CODE (6-Digit OTP Boxes) */}
                        {step === 'verify-email' && (
                            <div className="flex flex-col">
                                {renderStepHeader('Verify Email', () => goToStep('register-email'))}
                                {renderAlerts()}

                                <p className="text-center text-sm text-slate-500 -mt-3 mb-5">
                                    Enter the 6-digit code sent to{' '}
                                    <span className="font-bold text-[#23262F]">{email}</span>
                                </p>

                                <form onSubmit={handleVerifyEmail} className="space-y-5">
                                    <div
                                        className="grid grid-cols-6 gap-2.5"
                                        onPaste={(e) => {
                                            e.preventDefault();
                                            updateOtpValue(emailCode, setEmailCode, 0, e.clipboardData.getData('text'));
                                        }}
                                    >
                                        {Array.from({ length: 6 }).map((_, index) => (
                                            <input
                                                key={index}
                                                ref={(el) => (otpRefs.current[index] = el)}
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={1}
                                                value={emailCode[index] || ''}
                                                onChange={(e) => updateOtpValue(emailCode, setEmailCode, index, e.target.value)}
                                                onKeyDown={(e) => handleOtpKeyDown(emailCode, setEmailCode, index, e)}
                                                aria-label={`Verification code digit ${index + 1}`}
                                                className="h-[52px] w-full rounded-[10px] border border-[#E5E7EB] bg-white text-center text-[18px] font-extrabold text-[#23262F] shadow-[0_12px_30px_rgba(0,0,0,0.07)] focus:border-[#43ACE9] focus:ring-4 focus:ring-[#43ACE9]/15 focus:outline-none"
                                            />
                                        ))}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading || emailCode.length < 6}
                                        className="w-full h-[50px] rounded-[12px] bg-[#23262F] text-[16px] font-semibold text-white hover:bg-[#16181e] disabled:opacity-50 disabled:cursor-not-allowed transition-opacity cursor-pointer"
                                    >
                                        {loading ? 'Verifying...' : 'Verify & Sign Up'}
                                    </button>
                                </form>

                                <div className="flex justify-center mt-4">
                                    <button
                                        type="button"
                                        disabled={loading || resendTimer > 0}
                                        onClick={handleResendEmailCode}
                                        className="text-sm font-bold text-[#23262F] hover:underline disabled:text-[#717680] disabled:no-underline cursor-pointer"
                                    >
                                        {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend Code'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* 8. VERIFY PHONE OTP (6-Digit OTP Boxes) */}
                        {step === 'verify-phone' && (
                            <div className="flex flex-col">
                                {renderStepHeader('Verify OTP', () => goToStep('register-phone'))}
                                {renderAlerts()}

                                <p className="text-center text-sm text-slate-500 -mt-3 mb-5">
                                    Enter the OTP sent to{' '}
                                    <span className="font-bold text-[#23262F] whitespace-nowrap">{phone}</span>
                                </p>

                                <form onSubmit={handleVerifyPhone} className="space-y-5">
                                    <div
                                        className="grid grid-cols-6 gap-2.5"
                                        onPaste={(e) => {
                                            e.preventDefault();
                                            updateOtpValue(phoneOtp, setPhoneOtp, 0, e.clipboardData.getData('text'));
                                        }}
                                    >
                                        {Array.from({ length: 6 }).map((_, index) => (
                                            <input
                                                key={index}
                                                ref={(el) => (otpRefs.current[index] = el)}
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={1}
                                                value={phoneOtp[index] || ''}
                                                onChange={(e) => updateOtpValue(phoneOtp, setPhoneOtp, index, e.target.value)}
                                                onKeyDown={(e) => handleOtpKeyDown(phoneOtp, setPhoneOtp, index, e)}
                                                aria-label={`OTP digit ${index + 1}`}
                                                className="h-[52px] w-full rounded-[10px] border border-[#E5E7EB] bg-white text-center text-[18px] font-extrabold text-[#23262F] shadow-[0_12px_30px_rgba(0,0,0,0.07)] focus:border-[#43ACE9] focus:ring-4 focus:ring-[#43ACE9]/15 focus:outline-none"
                                            />
                                        ))}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading || phoneOtp.length < 6}
                                        className="w-full h-[50px] rounded-[12px] bg-[#23262F] text-[16px] font-semibold text-white hover:bg-[#16181e] disabled:opacity-50 disabled:cursor-not-allowed transition-opacity cursor-pointer"
                                    >
                                        {loading ? 'Verifying...' : 'Verify & Sign Up'}
                                    </button>
                                </form>

                                <div className="flex justify-center mt-4">
                                    <button
                                        type="button"
                                        disabled={loading || resendTimer > 0}
                                        onClick={handleResendPhoneOtp}
                                        className="text-sm font-bold text-[#23262F] hover:underline disabled:text-[#717680] disabled:no-underline cursor-pointer"
                                    >
                                        {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend Code'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* 9. FORGOT PASSWORD */}
                        {step === 'forgot' && (
                            <div>
                                {renderStepHeader('Login or Sign up', () => goToStep('login-email'))}

                                {forgotSent ? (
                                    <div className="text-center py-2">
                                        <img
                                            src="/assets/images/send_email.png"
                                            alt="Email sent"
                                            className="w-[110px] h-[110px] mx-auto mb-4 object-contain"
                                        />
                                        <h2 className="text-[24px] font-bold text-[#23262F] mb-2">
                                            Check your email
                                        </h2>
                                        <p className="text-sm text-slate-500 mb-6">
                                            We have sent a password reset link to{' '}
                                            <span className="font-semibold text-[#23262F]">{email}</span>.
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => goToStep('login-email')}
                                            className={primaryBtnClass}
                                        >
                                            Back to Login
                                        </button>
                                    </div>
                                ) : (
                                    <div>
                                        <div className="text-center mb-6">
                                            <img
                                                src="/assets/images/forgetpassword.svg"
                                                alt="Forgot password"
                                                className="mx-auto mt-2 mb-4 max-h-[140px] w-auto"
                                            />
                                            <h2 className="text-[24px] font-bold text-[#23262F] mb-2">
                                                Forgot your password?
                                            </h2>
                                            <p className="text-sm text-slate-500">
                                                Enter the email address associated with your account and we&apos;ll send you a link to reset your password.
                                            </p>
                                        </div>

                                        {renderAlerts()}

                                        <form onSubmit={handleForgotPassword} className="space-y-4">
                                            <input
                                                type="email"
                                                required
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                placeholder="Enter your email"
                                                className={inputClass}
                                            />
                                            <button type="submit" disabled={loading} className={primaryBtnClass}>
                                                {loading ? 'Sending...' : 'Send Link'}
                                            </button>
                                        </form>
                                    </div>
                                )}
                            </div>
                        )}
                    </DialogPanel>
                </div>
            </div>
        </Dialog>
    );
}
