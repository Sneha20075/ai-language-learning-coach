import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { LogOut, Check, Edit2, X, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { SUPPORTED_LANGUAGES } from "../utils/languages";
import { api, getApiError } from "../utils/api";
import { LoadingState, ErrorState } from "../components/StateViews";

const Profile = () => {
  const navigate = useNavigate();
  const { updateProfile, logout } = useAuth();

  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  const [name, setName] = useState("");
  const [nativeLanguage, setNativeLanguage] = useState("English");
  const [targetLanguage, setTargetLanguage] = useState("Spanish");
  const [proficiencyLevel, setProficiencyLevel] = useState("Beginner");
  const [newPassword, setNewPassword] = useState("");
  const [updating, setUpdating] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/auth/profile");
      if (res.data?.success && res.data.data) {
        const p = res.data.data;
        setProfileData(p);
        setName(p.name || "");
        setNativeLanguage(p.nativeLanguage || "English");
        setTargetLanguage(p.targetLanguage || "Spanish");
        setProficiencyLevel(p.proficiencyLevel || "Beginner");
      }
    } catch (err) {
      setError(getApiError(err, "Could not load profile."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleLogout = () => {
    logout();
    toast.success("Logged out.");
    navigate("/login");
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Name must be at least 2 characters.");
      return;
    }
    if (newPassword && newPassword.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }

    setUpdating(true);
    try {
      const payload = {
        name: name.trim(),
        nativeLanguage,
        targetLanguage,
        proficiencyLevel,
      };
      if (newPassword) payload.password = newPassword;

      const updated = await updateProfile(payload);
      setProfileData(updated);
      setNewPassword("");
      setIsEditing(false);
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(getApiError(err, "Could not update profile."));
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <LoadingState message="Loading profile..." />;
  if (error) return <ErrorState message={error} onRetry={loadProfile} />;
  if (!profileData) return null;

  return (
    <div className="page-shell">
      <div className="page-container max-w-3xl space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold text-slate-900">Profile</h1>
            <p className="text-sm text-slate-600">
              Manage your account details and language preferences.
            </p>
          </div>
          <button type="button" onClick={handleLogout} className="btn-danger w-fit">
            <LogOut size={16} aria-hidden="true" />
            Log out
          </button>
        </header>

        {/* Stats Strip */}
        <section className="grid grid-cols-3 gap-4">
          <div className="card text-center py-4">
            <div className="text-2xl font-bold text-slate-900">{profileData.totalXP || 0}</div>
            <div className="text-xs font-medium text-slate-500">Total XP</div>
          </div>
          <div className="card text-center py-4">
            <div className="text-2xl font-bold text-emerald-700">{profileData.streak || 0}d</div>
            <div className="text-xs font-medium text-slate-500">Streak</div>
          </div>
          <div className="card text-center py-4">
            <div className="text-2xl font-bold text-indigo-700">Lv. {profileData.level || 1}</div>
            <div className="text-xs font-medium text-slate-500">Level</div>
          </div>
        </section>

        {/* Account Form */}
        <section className="card space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <h2 className="text-lg font-bold text-slate-900">Account & Preferences</h2>
            {!isEditing && (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="btn-secondary !py-2"
              >
                <Edit2 size={15} aria-hidden="true" />
                Edit
              </button>
            )}
          </div>

          {isEditing ? (
            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="profile-name" className="label-text">
                    Full name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="profile-email" className="label-text">
                    Email
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    disabled
                    value={profileData.email}
                    className="input-field bg-slate-100 text-slate-500 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="profile-native" className="label-text">
                    Native language
                  </label>
                  <select
                    id="profile-native"
                    value={nativeLanguage}
                    onChange={(e) => setNativeLanguage(e.target.value)}
                    className="input-field"
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="profile-target" className="label-text">
                    Target language
                  </label>
                  <select
                    id="profile-target"
                    value={targetLanguage}
                    onChange={(e) => setTargetLanguage(e.target.value)}
                    className="input-field"
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="profile-level" className="label-text">
                    Proficiency level
                  </label>
                  <select
                    id="profile-level"
                    value={proficiencyLevel}
                    onChange={(e) => setProficiencyLevel(e.target.value)}
                    className="input-field"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="profile-new-password" className="label-text">
                    New password (optional)
                  </label>
                  <input
                    id="profile-new-password"
                    type="password"
                    minLength={8}
                    placeholder="Min. 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-200">
                <button type="submit" disabled={updating} className="btn-primary">
                  {updating ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Check size={16} aria-hidden="true" />
                  )}
                  Save changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setName(profileData.name || "");
                    setNativeLanguage(profileData.nativeLanguage || "English");
                    setTargetLanguage(profileData.targetLanguage || "Spanish");
                    setProficiencyLevel(profileData.proficiencyLevel || "Beginner");
                    setNewPassword("");
                  }}
                  className="btn-secondary"
                >
                  <X size={16} aria-hidden="true" />
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div>
                <dt className="text-slate-500 mb-1">Full name</dt>
                <dd className="font-semibold text-slate-900">{profileData.name}</dd>
              </div>
              <div>
                <dt className="text-slate-500 mb-1">Email</dt>
                <dd className="font-semibold text-slate-900 break-all">{profileData.email}</dd>
              </div>
              <div>
                <dt className="text-slate-500 mb-1">Native language</dt>
                <dd className="font-semibold text-slate-900">{profileData.nativeLanguage}</dd>
              </div>
              <div>
                <dt className="text-slate-500 mb-1">Target language</dt>
                <dd className="font-semibold text-indigo-700">{profileData.targetLanguage}</dd>
              </div>
              <div>
                <dt className="text-slate-500 mb-1">Proficiency level</dt>
                <dd className="font-semibold text-slate-900">{profileData.proficiencyLevel}</dd>
              </div>
            </dl>
          )}
        </section>
      </div>
    </div>
  );
};

export default Profile;
