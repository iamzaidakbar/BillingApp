import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserCircle, Mail, Phone, FileText, Edit, Github, Linkedin, Globe2, Calendar, User, Hash } from 'lucide-react';
import { auth } from '../lib/api';
import showToast from '../lib/toast';

interface ProfileData {
  _id: string;
  username: string;
  nickname?: string;
  email?: string;
  phone?: string;
  gender?: 'male' | 'female' | 'other' | 'prefer-not-to-say';
  bio?: string;
  profileImage?: string;
  github?: string;
  linkedin?: string;
  portfolio?: string;
  favorites: string[];
  createdAt: string;
  updatedAt: string;
}

export function ProfilePage() {
  const navigate = useNavigate();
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
      showToast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center text-slate-400">
          <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-sm">Loading profile...</p>
        </div>
      </div>
    );
  }

  const getGenderLabel = (gender?: string) => {
    if (!gender) return 'Not specified';
    const labels: Record<string, string> = {
      male: 'Male',
      female: 'Female',
      other: 'Other',
      'prefer-not-to-say': 'Prefer not to say',
    };
    return labels[gender] || gender;
  };

  return (
    <div className="min-h-screen bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
              <UserCircle className="w-8 h-8 text-emerald-400" />
              Profile
            </h1>
            <p className="text-slate-400">View your profile information</p>
          </div>
          <button
            onClick={() => navigate('/admin/manage-profile')}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-lg transition-colors"
          >
            <Edit className="w-4 h-4" />
            Manage Profile
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Profile Card */}
          <div className="lg:col-span-1">
            <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
              {/* Profile Image */}
              <div className="flex flex-col items-center mb-6">
                {profile?.profileImage ? (
                  <img
                    src={profile.profileImage}
                    alt="Profile"
                    className="w-32 h-32 rounded-full object-cover border-4 border-emerald-500/20 shadow-xl mb-4"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 border-4 border-emerald-500/20 flex items-center justify-center shadow-xl mb-4">
                    <UserCircle className="w-16 h-16 text-white" />
                  </div>
                )}
                <h2 className="text-xl font-bold text-white">
                  {profile?.nickname || profile?.username || 'User'}
                </h2>
                {profile?.nickname && (
                  <p className="text-sm text-slate-400">@{profile.username}</p>
                )}
              </div>

              {/* Contact Info Cards */}
              <div className="space-y-3">
                {profile?.email && (
                  <a
                    href={`mailto:${profile.email}`}
                    className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-emerald-500/50 hover:bg-slate-800 transition-colors group"
                  >
                    <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center group-hover:bg-emerald-500/20 transition-colors">
                      <Mail className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-slate-500">Email</p>
                      <p className="text-sm font-medium text-white truncate">{profile.email}</p>
                    </div>
                  </a>
                )}

                {profile?.phone && (
                  <a
                    href={`tel:${profile.phone}`}
                    className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-emerald-500/50 hover:bg-slate-800 transition-colors group"
                  >
                    <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                      <Phone className="w-5 h-5 text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-slate-500">Phone</p>
                      <p className="text-sm font-medium text-white">{profile.phone}</p>
                    </div>
                  </a>
                )}

                <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg border border-slate-700">
                  <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-purple-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-500">Member Since</p>
                    <p className="text-sm font-medium text-white">
                      {profile?.createdAt
                        ? new Date(profile.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                          })
                        : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Social Media Links */}
              {(profile?.github || profile?.linkedin || profile?.portfolio) && (
                <div className="mt-6 pt-6 border-t border-slate-800">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                    Social Media
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {profile?.github && (
                      <a
                        href={profile.github}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-emerald-500/50 rounded-lg transition-colors group"
                        title="GitHub"
                      >
                        <Github className="w-5 h-5 text-slate-400 group-hover:text-white transition-colors" />
                        <span className="text-sm font-medium text-slate-300 group-hover:text-white">GitHub</span>
                      </a>
                    )}
                    {profile?.linkedin && (
                      <a
                        href={profile.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-emerald-500/50 rounded-lg transition-colors group"
                        title="LinkedIn"
                      >
                        <Linkedin className="w-5 h-5 text-slate-400 group-hover:text-white transition-colors" />
                        <span className="text-sm font-medium text-slate-300 group-hover:text-white">LinkedIn</span>
                      </a>
                    )}
                    {profile?.portfolio && (
                      <a
                        href={profile.portfolio}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-emerald-500/50 rounded-lg transition-colors group"
                        title="Portfolio"
                      >
                        <Globe2 className="w-5 h-5 text-slate-400 group-hover:text-white transition-colors" />
                        <span className="text-sm font-medium text-slate-300 group-hover:text-white">Portfolio</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Personal Information */}
            <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
              <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <User className="w-5 h-5 text-emerald-400" />
                Personal Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Username */}
                <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                  <p className="text-xs text-slate-500 mb-1 flex items-center gap-2">
                    <Hash className="w-3 h-3" />
                    Username
                  </p>
                  <p className="text-sm font-medium text-white">{profile?.username || 'N/A'}</p>
                </div>

                {/* Nickname */}
                {profile?.nickname && (
                  <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                    <p className="text-xs text-slate-500 mb-1 flex items-center gap-2">
                      <UserCircle className="w-3 h-3" />
                      Nickname
                    </p>
                    <p className="text-sm font-medium text-white">{profile.nickname}</p>
                  </div>
                )}

                {/* Gender */}
                {profile?.gender && (
                  <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                    <p className="text-xs text-slate-500 mb-1">Gender</p>
                    <p className="text-sm font-medium text-white">{getGenderLabel(profile.gender)}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Bio */}
            {profile?.bio && (
              <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-400" />
                  About
                </h3>
                <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                  <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">{profile.bio}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
