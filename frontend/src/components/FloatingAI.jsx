import { useState } from "react";
import { MessageSquare, X, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

const FloatingAI = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {isOpen && (
        <div
          role="dialog"
          aria-label="Quick AI Coach shortcut"
          className="absolute bottom-16 right-0 w-72 card shadow-xl border border-slate-200 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">AI Language Coach</h2>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="Close coach preview"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <p className="text-sm text-slate-600">
            Practice conversations, get grammar corrections, or describe photos with instant feedback.
          </p>
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              navigate("/ai-coach");
            }}
            className="btn-primary w-full"
          >
            Open AI Coach
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-13 h-13 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg flex items-center justify-center transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        aria-label={isOpen ? "Close AI Coach button" : "Open AI Coach shortcut"}
      >
        {isOpen ? (
          <X size={22} aria-hidden="true" />
        ) : (
          <MessageSquare size={22} aria-hidden="true" />
        )}
      </button>
    </div>
  );
};

export default FloatingAI;
