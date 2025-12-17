import { useState, useEffect, FormEvent, ChangeEvent } from 'react';
import { Settings, User, Mail, Phone, UserCircle, FileText, Lock, Upload, X, Save, Github, Linkedin, Globe2 } from 'lucide-react';
import { auth } from '../lib/api';
import { uploadImageToCloudinary } from '../utils/cloudinary';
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

export function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [formData, setFormData] = useState({
    nickname: '',
    email: '',
    phone: '',
    gender: '' as 'male' | 'female' | 'other' | 'prefer-not-to-say' | '',
    bio: '',
    profileImage: '',
    github: '',
    linkedin: '',
    portfolio: '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Password reset section
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [passwordResetData, setPasswordResetData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [resettingPassword, setResettingPassword] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await auth.getProfile();
      setProfile(data);
      setFormData({
        nickname: data.nickname || '',
        email: data.email || '',
        phone: data.phone || '',
        gender: data.gender || '',
        bio: data.bio || '',
        profileImage: data.profileImage || '',
        github: data.github || '',
        linkedin: data.linkedin || '',
        portfolio: data.portfolio || '',
      });
      setImagePreview(data.profileImage || null);
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      showToast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      showToast.error('Please select an image file');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      showToast.error('Image size must be less than 5MB');
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(profile?.profileImage || null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      let profileImageUrl = formData.profileImage;

      // Upload image if a new one was selected
      if (imageFile) {
        setUploadingImage(true);
        try {
          profileImageUrl = await uploadImageToCloudinary(imageFile, 'profile-images');
          showToast.success('Image uploaded successfully');
        } catch (error) {
          console.error('Image upload error:', error);
          showToast.error('Failed to upload image');
          setUploadingImage(false);
          setSaving(false);
          return;
        }
        setUploadingImage(false);
      }

      // Update profile
      const updatedProfile = await auth.updateProfile({
        nickname: formData.nickname || undefined,
        email: formData.email || undefined,
        phone: formData.phone || undefined,
        gender: formData.gender || undefined,
        bio: formData.bio || undefined,
        profileImage: profileImageUrl || undefined,
        github: formData.github || undefined,
        linkedin: formData.linkedin || undefined,
        portfolio: formData.portfolio || undefined,
      });

      setProfile(updatedProfile);
      setFormData({
        nickname: updatedProfile.nickname || '',
        email: updatedProfile.email || '',
        phone: updatedProfile.phone || '',
        gender: updatedProfile.gender || '',
        bio: updatedProfile.bio || '',
        profileImage: updatedProfile.profileImage || '',
        github: updatedProfile.github || '',
        linkedin: updatedProfile.linkedin || '',
        portfolio: updatedProfile.portfolio || '',
      });
      setImageFile(null);
      setImagePreview(updatedProfile.profileImage || null);

      showToast.success('Profile updated successfully');
    } catch (error: any) {
      console.error('Failed to update profile:', error);
      const message = error.response?.data?.message || 'Failed to update profile';
      showToast.error(message);
    } finally {
      setSaving(false);
    }
  };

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
      setShowPasswordReset(false);
    } catch (error: any) {
      console.error('Failed to reset password:', error);
      const message = error.response?.data?.message || 'Failed to reset password';
      showToast.error(message);
    } finally {
      setResettingPassword(false);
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

  return (
    <div className="min-h-screen bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Settings className="w-8 h-8 text-emerald-400" />
            Settings
          </h1>
          <p className="text-slate-400">Manage your profile and account settings</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Section */}
          <div className="lg:col-span-2 space-y-6">
            {/* Profile Information Card */}
            <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
              <div className="flex items-center gap-3 mb-6">
                <User className="w-5 h-5 text-emerald-400" />
                <h2 className="text-xl font-semibold text-white">Profile Information</h2>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Profile Image */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Profile Image
                  </label>
                  <div className="flex items-start gap-4">
                    <div className="relative">
                      {imagePreview ? (
                        <img
                          src={imagePreview}
                          alt="Profile"
                          className="w-24 h-24 rounded-full object-cover border-2 border-slate-700"
                        />
                      ) : (
                        <div className="w-24 h-24 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center">
                          <UserCircle className="w-12 h-12 text-slate-500" />
                        </div>
                      )}
                      {imageFile && (
                        <button
                          type="button"
                          onClick={removeImage}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center text-xs"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <div className="flex-1">
                      <label className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg cursor-pointer transition-colors">
                        <Upload className="w-4 h-4" />
                        <span className="text-sm">Upload Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="hidden"
                          disabled={uploadingImage || saving}
                        />
                      </label>
                      <p className="text-xs text-slate-500 mt-2">
                        JPG, PNG or GIF. Max size 5MB
                      </p>
                    </div>
                  </div>
                </div>

                {/* Username (read-only) */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Username
                  </label>
                  <input
                    type="text"
                    value={profile?.username || ''}
                    disabled
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-400 cursor-not-allowed"
                  />
                  <p className="text-xs text-slate-500 mt-1">Username cannot be changed</p>
                </div>

                {/* Nickname */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Nickname
                  </label>
                  <input
                    type="text"
                    name="nickname"
                    value={formData.nickname}
                    onChange={handleInputChange}
                    placeholder="Enter your nickname"
                    maxLength={50}
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Enter your email"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    Phone
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="Enter your phone number"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>

                {/* Gender */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Gender
                  </label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  >
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                    <option value="prefer-not-to-say">Prefer not to say</option>
                  </select>
                </div>

                {/* Bio */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Bio
                  </label>
                  <textarea
                    name="bio"
                    value={formData.bio}
                    onChange={handleInputChange}
                    placeholder="Tell us about yourself..."
                    maxLength={500}
                    rows={4}
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    {formData.bio.length}/500 characters
                  </p>
                </div>

                {/* GitHub */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                    <Github className="w-4 h-4" />
                    GitHub
                  </label>
                  <input
                    type="url"
                    name="github"
                    value={formData.github}
                    onChange={handleInputChange}
                    placeholder="https://github.com/username"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>

                {/* LinkedIn */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                    <Linkedin className="w-4 h-4" />
                    LinkedIn
                  </label>
                  <input
                    type="url"
                    name="linkedin"
                    value={formData.linkedin}
                    onChange={handleInputChange}
                    placeholder="https://linkedin.com/in/username"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>

                {/* Portfolio */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                    <Globe2 className="w-4 h-4" />
                    Portfolio
                  </label>
                  <input
                    type="url"
                    name="portfolio"
                    value={formData.portfolio}
                    onChange={handleInputChange}
                    placeholder="https://yourportfolio.com"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>

                {/* Submit Button */}
                <div className="flex justify-end pt-4">
                  <button
                    type="submit"
                    disabled={saving || uploadingImage}
                    className="px-6 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {saving || uploadingImage ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        {uploadingImage ? 'Uploading...' : 'Saving...'}
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Password Reset Card */}
            <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Lock className="w-5 h-5 text-emerald-400" />
                  <h2 className="text-xl font-semibold text-white">Password</h2>
                </div>
                <button
                  onClick={() => setShowPasswordReset(!showPasswordReset)}
                  className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  {showPasswordReset ? 'Cancel' : 'Change Password'}
                </button>
              </div>

              {showPasswordReset ? (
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
                    />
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
              ) : (
                <div className="text-slate-400 text-sm">
                  <p>To reset your password, use the "Forgot Password" feature on the login page.</p>
                  <p className="mt-2 text-slate-500">
                    If you need to change your password while logged in, please contact support.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Account Info Sidebar */}
          <div className="space-y-6">
            <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Account Information</h3>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-slate-500">Account Created</p>
                  <p className="text-white">
                    {profile?.createdAt
                      ? new Date(profile.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })
                      : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Last Updated</p>
                  <p className="text-white">
                    {profile?.updatedAt
                      ? new Date(profile.updatedAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })
                      : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Favorites</p>
                  <p className="text-white">{profile?.favorites?.length || 0} items</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
