import { Globe } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { SUPPORTED_LANGUAGES } from "../utils/languages";

function LanguageSwitcher({ id = "target-language-switcher", className = "" }) {
  const { targetLanguage, setTargetLanguage } = useAuth();

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <label htmlFor={id} className="sr-only">
        Target language
      </label>
      <div className="relative inline-flex items-center">
        <Globe
          size={16}
          className="text-slate-500 absolute left-3 pointer-events-none"
          aria-hidden="true"
        />
        <select
          id={id}
          value={targetLanguage}
          onChange={(e) => setTargetLanguage(e.target.value)}
          className="pl-9 pr-8 py-2 rounded-xl bg-white border border-slate-300 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 cursor-pointer"
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default LanguageSwitcher;
