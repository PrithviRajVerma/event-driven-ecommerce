import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, KeyRound } from 'lucide-react';
import { authApi } from '../api/authApi';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Forgot Password | Kinetic Goods';
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await authApi.forgotPassword(email.trim());
      setSent(true);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Unable to process your request right now. Please try again shortly.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-10 px-2">
      <div className="bg-white rounded-3xl border border-[#E6E2D8] p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-[#F0FDF4] text-[#166534] rounded-2xl flex items-center justify-center mx-auto">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-display font-extrabold text-[#141413]">
            Reset Your Password
          </h1>
          <p className="text-sm text-[#57534E]">
            Enter the email linked to your account and we&apos;ll send you a reset link.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium">
            {error}
          </div>
        )}

        {sent ? (
          <div className="p-5 bg-[#F0FDF4] border border-[#22C55E]/25 rounded-2xl text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-[#166534] mx-auto" />
            <p className="text-sm font-semibold text-[#052E16]">
              Check your inbox
            </p>
            <p className="text-xs text-[#14532D]">
              If an account exists for <strong>{email}</strong>, we&apos;ve sent password reset instructions.
            </p>
            <Link
              to="/login"
              className="inline-block mt-2 px-6 py-2.5 rounded-full bg-[#166534] text-white text-xs font-semibold hover:bg-[#14532D] transition"
            >
              Return to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-semibold text-[#57534E] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
                <input
                  id="forgot-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-5 rounded-full text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-50 transition"
            >
              {isSubmitting ? 'Sending Link...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-[#E6E2D8] text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E] hover:text-[#141413] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
