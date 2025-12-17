import { useState, FormEvent } from 'react';
import { Shield, Lock, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import showToast from '../lib/toast';

export function PasswordSecurityPage() {
  const [passwordResetData, setPasswordResetData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [resettingPassword, setResettingPassword] = useState(false);

  const handlePasswordReset = async (e: FormEvent) => {
    e.preventDefault();

    if (passwordResetData.newPassword !== passwordResetData.confirmPassword) {
      showToast.error('New passwords do not match');
      return;
    }

    if (passwordResetData.newPassword.length < 6) {
      showToast.error('Password must be at least 6 characters');
      return;
    }

    setResettingPassword(true);

    try {
      // Note: This requires a separate endpoint for changing password when logged in
      // For now, we'll show a message that they need to use forgot password
      showToast.error('Please use the "Forgot Password" feature to reset your password');
      setPasswordResetData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } catch (error: any) {
      console.error('Failed to reset password:', error);
      const message = error.response?.data?.message || 'Failed to reset password';
      showToast.error(message);
    } finally {
      setResettingPassword(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Shield className="w-8 h-8 text-emerald-400" />
            Password & Security
          </h1>
          <p className="text-slate-400">Manage your password and security settings</p>
        </div>

        <div className="space-y-6">
          {/* Change Password Card */}
          <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
            <div className="flex items-center gap-3 mb-6">
              <Lock className="w-5 h-5 text-emerald-400" />
              <h2 className="text-xl font-semibold text-white">Change Password</h2>
            </div>

            <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700 mb-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-slate-300 mb-2">
                    To reset your password, please use the "Forgot Password" feature on the login page.
                  </p>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg transition-colors text-sm font-medium"
                  >
                    Go to Login Page
                  </Link>
                </div>
              </div>
            </div>

            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Current Password
                </label>
                <input
                  type="password"
                  value={passwordResetData.currentPassword}
                  onChange={(e) =>
                    setPasswordResetData({ ...passwordResetData, currentPassword: e.target.value })
                  }
                  placeholder="Enter current password"
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  disabled
                />
                <p className="text-xs text-slate-500 mt-1">Password change feature coming soon</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  New Password
                </label>
                <input
                  type="password"
                  value={passwordResetData.newPassword}
                  onChange={(e) =>
                    setPasswordResetData({ ...passwordResetData, newPassword: e.target.value })
                  }
                  placeholder="Enter new password"
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  disabled
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={passwordResetData.confirmPassword}
                  onChange={(e) =>
                    setPasswordResetData({ ...passwordResetData, confirmPassword: e.target.value })
                  }
                  placeholder="Confirm new password"
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  disabled
                />
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={resettingPassword}
                  className="px-6 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resettingPassword ? 'Resetting...' : 'Reset Password'}
                </button>
              </div>
            </form>
          </div>

          {/* Security Information Card */}
          <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
            <div className="flex items-center gap-3 mb-6">
              <Shield className="w-5 h-5 text-emerald-400" />
              <h2 className="text-xl font-semibold text-white">Security Information</h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <div>
                  <p className="text-sm font-medium text-white">Two-Factor Authentication</p>
                  <p className="text-xs text-slate-400 mt-1">Add an extra layer of security</p>
                </div>
                <span className="text-sm text-slate-500">Not available</span>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <div>
                  <p className="text-sm font-medium text-white">Active Sessions</p>
                  <p className="text-xs text-slate-400 mt-1">Devices currently logged in</p>
                </div>
                <span className="text-sm text-slate-500">1 device</span>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <div>
                  <p className="text-sm font-medium text-white">Login History</p>
                  <p className="text-xs text-slate-400 mt-1">View recent login activity</p>
                </div>
                <span className="text-sm text-slate-500">Not available</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PasswordSecurityPage;
