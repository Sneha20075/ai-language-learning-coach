import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X, LogOut, Languages, Flame, Award, ChevronRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NAV_LINKS = [
  { label: "AI Coach", path: "/ai-coach" },
  { label: "Photo Translator", path: "/object-detection" },
  { label: "Learn", path: "/learn" },
  { label: "Flashcards", path: "/flashcards" },
  { label: "Quiz", path: "/quiz" },
  { label: "Progress", path: "/progress" },
  { label: "Leaderboard", path: "/leaderboard" },
];

function getInitials(name = "U") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/login");
  };

  return (
    <header className="sticky top-0 left-0 w-full z-50 h-16 bg-white/85 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_1px_12px_rgba(15,23,42,0.04)]">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 shrink-0 group focus-visible:outline-2 focus-visible:outline-indigo-600 rounded-xl"
          onClick={() => setMenuOpen(false)}
        >
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center shadow-[0_4px_12px_-3px_rgba(79,70,229,0.55)] group-hover:scale-105 transition-transform">
            <Languages size={19} aria-hidden="true" />
          </span>
          <span className="font-display text-[17px] font-extrabold text-slate-900 tracking-tight">
            Lingua<span className="text-indigo-600">Coach</span>
          </span>
        </Link>

        {/* Desktop Nav Pill Container */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-0.5 p-1 rounded-2xl bg-slate-100/90 border border-slate-200/70"
        >
          {NAV_LINKS.map((link) => {
            const active = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`relative px-3 py-1.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active ? "text-indigo-700 font-semibold" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-white shadow-[0_1px_4px_rgba(15,23,42,0.08)] border border-slate-200/70"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {isAuthenticated ? (
            <>
              {/* Real XP & Streak Pills */}
              <div className="hidden xl:flex items-center gap-1.5 mr-1">
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs font-mono font-semibold"
                  title="Current streak (IST)"
                >
                  <Flame size={13} aria-hidden="true" />
                  {user?.streak || 0}d
                </span>
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs font-mono font-semibold"
                  title="Total XP"
                >
                  <Award size={13} aria-hidden="true" />
                  {user?.totalXP || 0}
                </span>
              </div>

              <Link
                to="/profile"
                className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-slate-100/90 hover:bg-slate-200/70 border border-slate-200/80 transition"
                aria-label="Open profile"
              >
                <span className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-white text-xs font-bold flex items-center justify-center">
                  {getInitials(user?.name)}
                </span>
                <span className="text-sm font-semibold text-slate-800 max-w-[100px] truncate">
                  {user?.name || "Profile"}
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                aria-label="Log out"
                title="Log out"
              >
                <LogOut size={17} aria-hidden="true" />
              </button>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Log in
              </Link>
              <Link to="/signup" className="btn-primary !py-2">
                Get started
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="lg:hidden bg-white border-b border-slate-200 shadow-xl px-4 py-4 space-y-1.5"
          >
            {NAV_LINKS.map((link) => {
              const active = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    active
                      ? "bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200/70"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span>{link.label}</span>
                  <ChevronRight size={15} className="opacity-50" aria-hidden="true" />
                </Link>
              );
            })}

            <div className="pt-3 mt-2 border-t border-slate-200 space-y-2">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                        {getInitials(user?.name)}
                      </span>
                      {user?.name || "Profile"}
                    </span>
                    <span className="font-mono text-xs text-indigo-700">{user?.totalXP || 0} XP</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full btn-danger justify-center"
                  >
                    <LogOut size={16} aria-hidden="true" />
                    Log out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="btn-secondary w-full"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMenuOpen(false)}
                    className="btn-primary w-full"
                  >
                    Get started
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export default Navbar;
