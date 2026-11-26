import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Loader2, Mail } from 'lucide-react';
import { authApi } from '../api/authApi';
import { useToast } from '../context/ToastContext';

export const VerifyEmailPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const { showToast } = useToast();

  const [status, setStatus] = useState<'verifying' | 'success' | 'error' | 'no-token'>(
    token ? 'verifying' : 'no-token'
  );
  const [message, setMessage] = useState<string>('');
  const [resendEmail, setResendEmail] = useState('');
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    document.title = 'Verify Email | Kinetic Goods';
    if (!token) return;

    authApi
      .verifyEmail(token)
      .then((res) => {
        setStatus('success');
        setMessage(res.message || 'Your email has been verified. You can now sign in.');
      })
      .catch((err: any) => {
        setStatus('error');
        setMessage(
          err.response?.data?.message ||
            'This verification link is invalid or has expired.'
        );
      });
  }, [token]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setIsResending(true);
    try {
      const res = await authApi.resendVerification(resendEmail.trim());
      showToast(res.message || 'Verification email sent!', 'success');
      setResendEmail('');
    } catch (err: any) {
      showToast(
        err.response?.data?.message || 'Unable to resend verification email right now.',
        'error'
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-10 px-2">
      <div className="bg-white rounded-3xl border border-[#E6E2D8] p-8 text-center space-y-5">
        {status === 'verifying' && (
          <>
            <div className="w-12 h-12 rounded-2xl bg-[#F0FDF4] text-[#166534] flex items-center justify-center mx-auto">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
            <h1 className="text-2xl font-display font-extrabold text-[#141413]">
              Verifying Your Email
            </h1>
            <p className="text-sm text-[#57534E]">
              Please wait while we confirm your email address...
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-12 h-12 rounded-2xl bg-[#F0FDF4] text-[#166534] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-display font-extrabold text-[#141413]">
              Email Verified
            </h1>
            <p className="text-sm text-[#57534E]">{message}</p>
            <Link
              to="/login"
              className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold transition"
            >
              Sign In to Your Account
            </Link>
          </>
        )}

        {(status === 'error' || status === 'no-token') && (
          <>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-display font-extrabold text-[#141413]">
              {status === 'no-token' ? 'Verify Your Email' : 'Verification Failed'}
            </h1>
            <p className="text-sm text-[#57534E]">
              {status === 'no-token'
                ? 'Enter your email below to receive a fresh verification link.'
                : message}
            </p>

            <form onSubmit={handleResend} className="space-y-3 pt-2 text-left">
              <label htmlFor="resend-email" className="block text-xs font-semibold text-[#57534E]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
                <input
                  id="resend-email"
                  type="email"
                  required
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413]"
                />
              </div>
              <button
                type="submit"
                disabled={isResending}
                className="w-full py-3 rounded-full bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold disabled:opacity-50 transition"
              >
                {isResending ? 'Sending...' : 'Resend Verification Link'}
              </button>
            </form>

            <div className="pt-2">
              <Link to="/login" className="text-xs font-semibold text-[#166534] hover:underline">
                Back to Sign In
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
