import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Mail, Lock, Chrome, Phone, ArrowRight, ChefHat,
    X, CheckCircle2, AlertCircle, Loader2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { RecaptchaVerifier, signInWithPhoneNumber, auth } from '../services/firebase';

export default function LoginPage() {
    const [mode, setMode] = useState('email'); // 'email', 'signup', 'phone'
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [otp, setOtp] = useState('');
    const [verificationId, setVerificationId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const { loginWithGoogle, loginWithEmail, signupWithEmail, user } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (user) navigate('/');
    }, [user, navigate]);

    const handleGoogleLogin = async () => {
        setLoading(true);
        setError('');
        try {
            await loginWithGoogle();
        } catch (err) {
            setError('Google sign-in failed. Please try again.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleEmailAuth = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            if (mode === 'email') {
                await loginWithEmail(email, password);
            } else {
                await signupWithEmail(email, password);
            }
        } catch (err) {
            setError(err.message.replace('Firebase:', ''));
        } finally {
            setLoading(false);
        }
    };

    const setupRecaptcha = () => {
        if (!window.recaptchaVerifier) {
            window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
                'size': 'invisible'
            });
        }
    };

    const handleSendOtp = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            setupRecaptcha();
            const appVerifier = window.recaptchaVerifier;
            const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
            setVerificationId(confirmationResult);
        } catch (err) {
            setError('Failed to send OTP. Ensure phone number is in international format (+1...).');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await verificationId.confirm(otp);
        } catch (err) {
            setError('Invalid OTP. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-container">
                {/* Visual Side */}
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="login-visual"
                >
                    <div className="login-brand">
                        <div className="brand-icon">👨‍🍳</div>
                        <h1>FlavorAI</h1>
                    </div>
                    <div className="login-quote">
                        <p>&quot;Good food is the foundation of genuine happiness.&quot;</p>
                        <span>— Auguste Escoffier</span>
                    </div>
                </motion.div>

                {/* Form Side */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="login-content card-glass"
                >
                    <div className="login-header">
                        <h2>Welcome back</h2>
                        <p>Join our community of digital chefs</p>
                    </div>

                    <div id="recaptcha-container"></div>

                    <AnimatePresence mode="wait">
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="login-error"
                            >
                                <AlertCircle size={16} />
                                {error}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Quick Login Options */}
                    <div className="login-social">
                        <button className="btn btn-secondary w-full" onClick={handleSocialLogin_Google_Auth} id="google-login-btn">
                            <Chrome size={20} />
                            Sign in with Google
                        </button>
                    </div>

                    <div className="login-divider">
                        <span>or continue with {mode === 'phone' ? 'Phone' : 'Email'}</span>
                    </div>

                    {/* Auth Modes */}
                    <AnimatePresence mode="wait">
                        {mode === 'phone' ? (
                            <motion.form
                                key="phone"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="login-form"
                                onSubmit={verificationId ? handleVerifyOtp : handleSendOtp}
                            >
                                {!verificationId ? (
                                    <div className="input-group">
                                        <label>Phone Number</label>
                                        <div className="input-with-icon">
                                            <Phone size={18} />
                                            <input
                                                type="tel"
                                                placeholder="+1 234 567 8900"
                                                className="input"
                                                value={phoneNumber}
                                                onChange={(e) => setPhoneNumber(e.target.value)}
                                                required
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="input-group">
                                        <label>Enter 6-digit OTP</label>
                                        <input
                                            type="text"
                                            placeholder="123456"
                                            className="input text-center"
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value)}
                                            maxLength={6}
                                            required
                                        />
                                    </div>
                                )}
                                <button className="btn btn-primary w-full" disabled={loading}>
                                    {loading ? <Loader2 className="animate-spin" /> : (verificationId ? 'Verify OTP' : 'Send OTP')}
                                </button>
                            </motion.form>
                        ) : (
                            <motion.form
                                key="email"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="login-form"
                                onSubmit={handleEmailAuth}
                            >
                                <div className="input-group">
                                    <label>Email Address</label>
                                    <div className="input-with-icon">
                                        <Mail size={18} />
                                        <input
                                            type="email"
                                            placeholder="chef@flavorai.com"
                                            className="input"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="input-group">
                                    <label>Password</label>
                                    <div className="input-with-icon">
                                        <Lock size={18} />
                                        <input
                                            type="password"
                                            placeholder="••••••••"
                                            className="input"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>
                                <button className="btn btn-primary w-full" disabled={loading}>
                                    {loading ? <Loader2 className="animate-spin" /> : (mode === 'email' ? 'Sign In' : 'Create Account')}
                                </button>
                            </motion.form>
                        )}
                    </AnimatePresence>

                    {/* Switch Modes */}
                    <div className="login-footer">
                        {mode === 'email' ? (
                            <p>Don&apos;t have an account? <button onClick={() => setMode('signup')}>Sign up</button></p>
                        ) : mode === 'signup' ? (
                            <p>Already have an account? <button onClick={() => setMode('email')}>Sign in</button></p>
                        ) : (
                            <p>Found your email? <button onClick={() => setMode('email')}>Use email instead</button></p>
                        )}

                        {mode !== 'phone' && (
                            <button className="btn btn-ghost btn-sm mt-sm" onClick={() => setMode('phone')}>
                                <Phone size={14} /> Use Phone Number
                            </button>
                        )}
                    </div>
                </motion.div>
            </div>
        </div>
    );

    async function handleSocialLogin_Google_Auth() {
        await handleGoogleLogin();
    }
}
