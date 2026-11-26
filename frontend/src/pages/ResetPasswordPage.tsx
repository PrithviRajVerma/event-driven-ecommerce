import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Lock, CheckCircle2, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { authApi } from '../api/authApi';
import { useToast } from '../context/ToastContext';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Set New Password | Kinetic Goods';
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError('Missing password reset token. Please request a new reset link.');
      return;
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await authApi.resetPassword({ token, newPassword });
      setSuccess(true);
      showToast('Password updated! You can now sign in.', 'success');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Reset link is invalid or expired. Please request a new one.'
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
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-display font-extrabold text-[#141413]">
            Create New Password
          </h1>
          <p className="text-sm text-[#57534E]">
            Choose a strong password to secure your account.
          </p>
        </div>

        {!token && (
          <div className="p-4 bg-amber-50 border border-amber-700/25 rounded-2xl text-amber-800 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              No reset token found in the URL.{' '}
              <Link to="/forgot-password" className="font-semibold underline">
                Request a new reset link
              </Link>
              .
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium">
            {error}
          </div>
        )}

        {success ? (
          <div className="p-5 bg-[#F0FDF4] border border-[#22C55E]/25 rounded-2xl text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-[#166534] mx-auto" />
            <p className="text-sm font-semibold text-[#052E16]">Password Updated</p>
            <p className="text-xs text-[#14532D]">Redirecting you to sign in...</p>
            <Link
              to="/login"
              className="inline-block px-6 py-2.5 rounded-full bg-[#166534] text-white text-xs font-semibold hover:bg-[#14532D] transition"
            >
              Sign In Now
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reset-pass" className="block text-xs font-semibold text-[#57534E] mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
                <input
                  id="reset-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full pl-10 pr-10 py-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413]"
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
              <label htmlFor="reset-confirm" className="block text-xs font-semibold text-[#57534E] mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
                <input
                  id="reset-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !token}
              className="w-full py-3 px-5 rounded-full text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-50 transition"
            >
              {isSubmitting ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
