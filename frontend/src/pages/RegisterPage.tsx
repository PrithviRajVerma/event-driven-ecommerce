import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus, Mail, Lock, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export const RegisterPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register } = useAuth();

  useEffect(() => {
    document.title = 'Create Account | Kinetic Goods';
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setIsSubmitting(true);
    try {
      const msg = await register({ email, password });
      setSuccessMsg(msg || 'Account created! Please check your inbox to verify your email.');
    } catch (err: any) {
      console.error('Registration error', err);
      setError(err.response?.data?.message || 'Registration failed. Please try a different email.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8 sm:py-12 px-2">
      <div className="bg-white rounded-3xl border border-[#E6E2D8] p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-[#F0FDF4] text-[#166534] rounded-2xl flex items-center justify-center mx-auto">
            <UserPlus className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-display font-extrabold text-[#141413]">
            Create an Account
          </h1>
          <p className="text-sm text-[#57534E]">
            Save favorites to your wishlist and track orders effortlessly.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium">
            {error}
          </div>
        )}

        {successMsg ? (
          <div className="p-5 bg-[#F0FDF4] border border-[#22C55E]/25 rounded-2xl text-[#052E16] text-sm space-y-3 text-center">
            <CheckCircle2 className="w-8 h-8 text-[#166534] mx-auto" />
            <p className="font-semibold">{successMsg}</p>
            <p className="text-xs text-[#14532D]">
              We&apos;ve sent a verification link to your email address. Once confirmed, you can sign in anytime.
            </p>
            <Link
              to="/login"
              className="inline-block mt-2 px-6 py-2.5 bg-[#166534] text-white rounded-full text-xs font-semibold hover:bg-[#14532D] transition"
            >
              Go to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-[#57534E] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413] placeholder:text-[#78716C]"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-[#57534E] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413] placeholder:text-[#78716C]"
                  placeholder="At least 8 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#141413] p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-xs font-semibold text-[#57534E] mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413] placeholder:text-[#78716C]"
                  placeholder="Repeat password"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-5 rounded-full text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-50 transition"
            >
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#E6E2D8]" />
              <span className="shrink mx-3 text-[11px] font-semibold text-[#78716C] uppercase tracking-wider">
                or
              </span>
              <div className="flex-grow border-t border-[#E6E2D8]" />
            </div>

            <a
              href="http://localhost:8081/oauth2/authorization/google"
              className="w-full py-2.5 px-5 rounded-full text-sm font-semibold text-[#141413] bg-[#F7F5F0] hover:bg-[#EFECE6] border border-[#E6E2D8] transition flex items-center justify-center gap-2.5"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.08.72-2.45 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.05 21.18 7.21 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.03 14.02A7.19 7.19 0 0 1 4.65 12c0-.7.12-1.38.38-2.02V6.84H1.03A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.03 5.16l4-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.82 1.03 6.84l4 3.14c.98-2.94 3.73-5.23 6.97-5.23Z"
                />
              </svg>
              <span>Sign up with Google</span>
            </a>
          </form>
        )}

        <div className="pt-4 border-t border-[#E6E2D8] text-center">
          <p className="text-xs text-[#57534E]">
            Already have an account?{' '}
            <Link to="/login" className="text-[#166534] font-semibold hover:underline underline-offset-2">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
