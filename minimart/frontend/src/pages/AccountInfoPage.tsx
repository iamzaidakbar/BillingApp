import { useState, useEffect } from 'react';
import { Info, User, Calendar, Star, Hash } from 'lucide-react';
import { auth } from '../lib/api';
import showToast from '../lib/toast';

interface ProfileData {
  _id: string;
  username: string;
  nickname?: string;
  email?: string;
  phone?: string;
  favorites: string[];
  createdAt: string;
  updatedAt: string;
}

export function AccountInfoPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileData | null>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await auth.getProfile();
      setProfile(data);
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      showToast.error('Failed to load account information');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center text-slate-400">
          <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-sm">Loading account information...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Info className="w-8 h-8 text-emerald-400" />
            Account Information
          </h1>
          <p className="text-slate-400">View your account details and statistics</p>
        </div>

        <div className="space-y-6">
          {/* Account Details Card */}
          <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
            <div className="flex items-center gap-3 mb-6">
              <User className="w-5 h-5 text-emerald-400" />
              <h2 className="text-xl font-semibold text-white">Account Details</h2>
            </div>

            <div className="space-y-4">
              {/* Username */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Username
                </label>
                <div className="px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white">
                  {profile?.username || 'N/A'}
                </div>
                <p className="text-xs text-slate-500 mt-1">Username cannot be changed</p>
              </div>

              {/* Display Name */}
              {profile?.nickname && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Display Name
                  </label>
                  <div className="px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white">
                    {profile.nickname}
                  </div>
                </div>
              )}

              {/* Email */}
              {profile?.email && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Email
                  </label>
                  <div className="px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white">
                    {profile.email}
                  </div>
                </div>
              )}

              {/* Phone */}
              {profile?.phone && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Phone
                  </label>
                  <div className="px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white">
                    {profile.phone}
                  </div>
                </div>
              )}

              {/* User ID */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                  <Hash className="w-4 h-4" />
                  User ID
                </label>
                <div className="px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-400 font-mono text-sm">
                  {profile?._id || 'N/A'}
                </div>
              </div>
            </div>
          </div>

          {/* Account Statistics Card */}
          <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
            <div className="flex items-center gap-3 mb-6">
              <Calendar className="w-5 h-5 text-emerald-400" />
              <h2 className="text-xl font-semibold text-white">Account Statistics</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Account Created */}
              <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <p className="text-xs text-slate-500 mb-1">Account Created</p>
                <p className="text-sm font-medium text-white">
                  {profile?.createdAt
                    ? new Date(profile.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })
                    : 'N/A'}
                </p>
                {profile?.createdAt && (
                  <p className="text-xs text-slate-500 mt-1">
                    {new Date(profile.createdAt).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                )}
              </div>

              {/* Last Updated */}
              <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <p className="text-xs text-slate-500 mb-1">Last Updated</p>
                <p className="text-sm font-medium text-white">
                  {profile?.updatedAt
                    ? new Date(profile.updatedAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })
                    : 'N/A'}
                </p>
                {profile?.updatedAt && (
                  <p className="text-xs text-slate-500 mt-1">
                    {new Date(profile.updatedAt).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                )}
              </div>

              {/* Favorites */}
              <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <p className="text-xs text-slate-500 mb-1 flex items-center gap-2">
                  <Star className="w-3 h-3" />
                  Favorites
                </p>
                <p className="text-2xl font-bold text-white">{profile?.favorites?.length || 0}</p>
                <p className="text-xs text-slate-500 mt-1">Favorite menu items</p>
              </div>

              {/* Account Status */}
              <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <p className="text-xs text-slate-500 mb-1">Account Status</p>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 text-emerald-400 rounded-md text-sm font-medium">
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                  Active
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AccountInfoPage;
