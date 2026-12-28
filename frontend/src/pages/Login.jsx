import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { Mail, Lock, ArrowRight, Loader2, Languages, CheckCircle2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getApiError } from "../utils/api";

const POINTS = [
  "Remembers last 10 messages in AI Coach",
  "Structured grammar corrections saved to Progress",
  "Server-side SM-2 flashcard scheduling",
];

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/progress";

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
      toast.success("Logged in successfully.");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = getApiError(err, "Invalid email or password.");
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-shell flex items-center justify-center">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.18)]">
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
              Pick up right where you left off.
            </h2>
            <ul className="space-y-3 text-sm text-slate-300">
              {POINTS.map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2
                    size={17}
                    className="text-emerald-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative z-10 text-xs text-slate-400">
            JWT-secured · IST streak tracking
          </div>
        </div>

        {/* Right Form */}
        <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center">
          <div className="max-w-sm w-full mx-auto space-y-6">
            <div className="space-y-1.5">
              <h1 className="font-display text-3xl font-bold text-slate-900">Log in</h1>
              <p className="text-sm text-slate-600">
                Enter your email and password to continue.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="label-text">
                  Email
                </label>
                <div className="relative">
                  <Mail
                    size={18}
                    className="text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="label-text">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={18}
                    className="text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-field pl-10"
                  />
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
                    Logging in...
                  </>
                ) : (
                  <>
                    Log in
                    <ArrowRight size={16} aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <p className="text-center text-sm text-slate-600 pt-3 border-t border-slate-200">
              Don't have an account?{" "}
              <Link to="/signup" className="text-indigo-600 font-semibold hover:underline">
                Get started
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
