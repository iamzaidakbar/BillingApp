import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserCircle, Mail, Phone, FileText, Edit, Github, Linkedin, Globe2, Calendar } from 'lucide-react';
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
        <div className="mb-8 flex items-center justify-between">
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

        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
          <div className="space-y-6">
            {/* Profile Image Section */}
            <div className="pb-6 border-b border-slate-800">
              <label className="block text-sm font-medium text-slate-300 mb-4">
                Profile Image
              </label>
              <div className="flex items-start gap-6">
                {profile?.profileImage ? (
                  <img
                    src={profile.profileImage}
                    alt="Profile"
                    className="w-32 h-32 rounded-xl object-cover border-2 border-slate-700 shadow-lg"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-xl bg-slate-800 border-2 border-slate-700 flex items-center justify-center shadow-lg">
                    <UserCircle className="w-16 h-16 text-slate-500" />
                  </div>
                )}
              </div>
            </div>

            {/* Personal Information - Horizontal Layout */}
            <div>
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">
                Personal Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Username */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Username
                  </label>
                  <div className="px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white">
                    {profile?.username || 'N/A'}
                  </div>
                </div>

                {/* Nickname */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Nickname
                  </label>
                  <div className="px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white">
                    {profile?.nickname || 'Not set'}
                  </div>
                </div>

                {/* Gender */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Gender
                  </label>
                  <div className="px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white">
                    {getGenderLabel(profile?.gender)}
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    Email
                  </label>
                  <div className="px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white">
                    {profile?.email || 'Not set'}
                  </div>
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    Phone
                  </label>
                  <div className="px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white">
                    {profile?.phone || 'Not set'}
                  </div>
                </div>

                {/* Account Created */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Account Created
                  </label>
                  <div className="px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white">
                    {profile?.createdAt
                      ? new Date(profile.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })
                      : 'N/A'}
                  </div>
                </div>
              </div>
            </div>

            {/* Bio - Full Width */}
            {profile?.bio && (
              <div>
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">
                  About
                </h3>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Bio
                  </label>
                  <div className="px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white whitespace-pre-wrap">
                    {profile.bio}
                  </div>
                </div>
              </div>
            )}

            {/* Social Links - Horizontal Layout */}
            {(profile?.github || profile?.linkedin || profile?.portfolio) && (
              <div>
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">
                  Social Links
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* GitHub */}
                  {profile?.github && (
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                        <Github className="w-4 h-4" />
                        GitHub
                      </label>
                      <a
                        href={profile.github}
                        target="_blank"
                        rel="noreferrer"
                        className="block px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-emerald-400 hover:text-emerald-300 hover:border-emerald-500/50 transition-colors truncate"
                      >
                        {profile.github}
                      </a>
                    </div>
                  )}

                  {/* LinkedIn */}
                  {profile?.linkedin && (
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                        <Linkedin className="w-4 h-4" />
                        LinkedIn
                      </label>
                      <a
                        href={profile.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        className="block px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-emerald-400 hover:text-emerald-300 hover:border-emerald-500/50 transition-colors truncate"
                      >
                        {profile.linkedin}
                      </a>
                    </div>
                  )}

                  {/* Portfolio */}
                  {profile?.portfolio && (
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                        <Globe2 className="w-4 h-4" />
                        Portfolio
                      </label>
                      <a
                        href={profile.portfolio}
                        target="_blank"
                        rel="noreferrer"
                        className="block px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-emerald-400 hover:text-emerald-300 hover:border-emerald-500/50 transition-colors truncate"
                      >
                        {profile.portfolio}
                      </a>
                    </div>
                  )}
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
