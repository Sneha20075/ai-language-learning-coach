import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { User, Mail, Lock, ArrowRight, Loader2, Languages } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { SUPPORTED_LANGUAGES } from "../utils/languages";
import { getApiError } from "../utils/api";

function Signup() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    nativeLanguage: "English",
    targetLanguage: "Spanish",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.name.trim().length < 2) {
      setError("Name must be at least 2 characters long.");
      return;
    }
    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);
    try {
      await register({
        ...formData,
        name: formData.name.trim(),
        email: formData.email.trim(),
      });
      toast.success("Account created successfully.");
      navigate("/learn", { replace: true });
    } catch (err) {
      const msg = getApiError(err, "Could not create account.");
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-shell flex items-center justify-center">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.18)]">
        {/* Left Brand Panel */}
        <div className="hidden lg:flex lg:col-span-5 bg-dark-panel text-white p-10 relative overflow-hidden flex-col justify-between">
          <div className="bg-grid-dark opacity-50 absolute inset-0 pointer-events-none" />
          <div className="relative z-10 inline-flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center">
              <Languages size={19} aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight">
              Lingua<span className="text-indigo-400">Coach</span>
            </span>
          </div>

          <div className="relative z-10 space-y-5">
            <h2 className="font-display text-3xl font-extrabold text-white leading-tight">
              Start practicing in under a minute.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Your target language syncs automatically across AI Coach, Photo Translator, Learn, Flashcards, Quiz, and Progress.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <span
                  key={lang}
                  className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-xs font-medium text-indigo-100"
                >
                  {lang}
                </span>
              ))}
            </div>
          </div>

          <div className="relative z-10 text-xs text-slate-400">
            Accounts start cleanly at 0 XP
          </div>
        </div>

        {/* Right Form */}
        <div className="lg:col-span-7 p-8 sm:p-10">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div className="space-y-1.5">
              <h1 className="font-display text-3xl font-bold text-slate-900">
                Create your account
              </h1>
              <p className="text-sm text-slate-600">
                Choose your languages to begin learning.
              </p>
            </div>

            <form onSubmit={handleSignup} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="signup-name" className="label-text">
                    Full name
                  </label>
                  <div className="relative">
                    <User
                      size={18}
                      className="text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="signup-name"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Your name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="input-field pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="signup-email" className="label-text">
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      size={18}
                      className="text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="signup-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="input-field pl-10"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="signup-password" className="label-text">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={18}
                    className="text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="signup-password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="signup-native" className="label-text">
                    Native language
                  </label>
                  <select
                    id="signup-native"
                    value={formData.nativeLanguage}
                    onChange={(e) => setFormData({ ...formData, nativeLanguage: e.target.value })}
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
                  <label htmlFor="signup-target" className="label-text">
                    Language to learn
                  </label>
                  <select
                    id="signup-target"
                    value={formData.targetLanguage}
                    onChange={(e) => setFormData({ ...formData, targetLanguage: e.target.value })}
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

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700"
                >
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                    Creating account...
                  </>
                ) : (
                  <>
                    Get started
                    <ArrowRight size={16} aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <p className="text-center text-sm text-slate-600 pt-3 border-t border-slate-200">
              Already have an account?{" "}
              <Link to="/login" className="text-indigo-600 font-semibold hover:underline">
                Log in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Signup;
