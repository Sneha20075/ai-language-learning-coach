import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { CheckCircle2, ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { api, getApiError } from "../utils/api";

function JoinBeta() {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    age: "",
    grade: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.firstName.trim() || !form.age || !form.grade) {
      setError("Please fill in all required fields.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      await api.post("/api/preregister", {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        age: Number(form.age),
        grade: form.grade,
      });
      toast.success("Saved to waitlist.");
      setSubmitted(true);
    } catch (err) {
      const msg = getApiError(err, "Could not save your registration. Please try again.");
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-shell flex items-center justify-center">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.18)]">
        {/* Left Panel */}
        <div className="lg:col-span-5 bg-dark-panel text-white p-8 sm:p-10 relative overflow-hidden flex flex-col justify-between gap-8">
          <div className="bg-grid-dark opacity-50 absolute inset-0 pointer-events-none" />
          <div className="relative z-10 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-indigo-200 text-xs font-semibold">
              Waitlist
            </span>
            <h1 className="font-display text-3xl font-extrabold text-white leading-tight">
              Join the beta waitlist
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Submit your basic learning profile to be recorded in the project database. No automated confirmation emails are sent.
            </p>
          </div>
          <div className="relative z-10 flex items-start gap-3 text-xs text-slate-300 bg-white/5 border border-white/10 rounded-2xl p-4">
            <ShieldCheck size={18} className="text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Waitlist entries are protected and viewable only by authenticated administrators.
            </span>
          </div>
        </div>

        {/* Right Form */}
        <div className="lg:col-span-7 p-8 sm:p-10 flex items-center">
          {submitted ? (
            <div className="w-full text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 size={34} aria-hidden="true" />
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                You are on the waitlist
              </h2>
              <p className="text-sm text-slate-600 max-w-sm mx-auto">
                Your entry has been saved to MongoDB. No email will be sent.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                <Link to="/signup" className="btn-primary">
                  Create account
                </Link>
                <Link to="/" className="btn-secondary">
                  Back home
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="w-full space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="waitlist-firstName" className="label-text">
                    First name *
                  </label>
                  <input
                    id="waitlist-firstName"
                    name="firstName"
                    type="text"
                    required
                    value={form.firstName}
                    onChange={handleChange}
                    placeholder="e.g., Priya"
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="waitlist-lastName" className="label-text">
                    Last name
                  </label>
                  <input
                    id="waitlist-lastName"
                    name="lastName"
                    type="text"
                    value={form.lastName}
                    onChange={handleChange}
                    placeholder="e.g., Sharma"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="waitlist-age" className="label-text">
                  Age *
                </label>
                <input
                  id="waitlist-age"
                  name="age"
                  type="number"
                  min="10"
                  max="120"
                  required
                  value={form.age}
                  onChange={handleChange}
                  placeholder="20"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="waitlist-grade" className="label-text">
                  Current status *
                </label>
                <select
                  id="waitlist-grade"
                  name="grade"
                  required
                  value={form.grade}
                  onChange={handleChange}
                  className="input-field"
                >
                  <option value="">Select an option</option>
                  <option value="Beginner Student">High School / Beginner</option>
                  <option value="Collegiate">College / University</option>
                  <option value="Professional">Working Professional</option>
                  <option value="Academic">Academic / Research</option>
                  <option value="Other">Independent Learner</option>
                </select>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700"
                >
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-2">
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                    Submitting...
                  </>
                ) : (
                  <>
                    Join waitlist
                    <ArrowRight size={16} aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default JoinBeta;
