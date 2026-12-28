import { Globe, ChevronDown } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { SUPPORTED_LANGUAGES } from "../utils/languages";

function LanguageSwitcher({ id = "target-language-switcher", className = "" }) {
  const { targetLanguage, setTargetLanguage } = useAuth();

  return (
    <div className={`inline-flex items-center ${className}`}>
      <label htmlFor={id} className="sr-only">
        Target language
      </label>
      <div className="relative inline-flex items-center w-full">
        <Globe
          size={15}
          className="text-indigo-600 absolute left-3 pointer-events-none"
          aria-hidden="true"
        />
        <select
          id={id}
          value={targetLanguage}
          onChange={(e) => setTargetLanguage(e.target.value)}
          className="w-full appearance-none pl-9 pr-8 py-2 rounded-xl bg-white border border-slate-300/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] text-sm font-semibold text-slate-800 hover:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/15 focus:border-indigo-500 cursor-pointer transition"
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>
        <ChevronDown
          size={15}
          className="text-slate-500 absolute right-2.5 pointer-events-none"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

export default LanguageSwitcher;
