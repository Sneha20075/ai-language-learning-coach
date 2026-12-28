import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { CheckCircle2, ArrowRight, Loader2 } from "lucide-react";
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
      <div className="w-full max-w-lg space-y-6">
        <header className="text-center space-y-2">
          <span className="badge-primary">Waitlist</span>
          <h1 className="text-3xl font-bold text-slate-900">Join the beta waitlist</h1>
          <p className="text-sm text-slate-600">
            Your entry is stored in our project database. This app does not send automated emails.
          </p>
        </header>

        <div className="card">
          {submitted ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 size={30} aria-hidden="true" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">You are on the waitlist</h2>
              <p className="text-sm text-slate-600">
                Your details have been saved. No confirmation email will be sent.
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
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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

              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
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
