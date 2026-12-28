import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageSquare, X, ArrowRight, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";

const FloatingAI = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            role="dialog"
            aria-label="Quick AI Coach shortcut"
            className="absolute bottom-16 right-0 w-72 bg-white rounded-2xl border border-slate-200 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.28)] overflow-hidden"
          >
            <div className="bg-dark-panel px-4 py-3.5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-emerald-400" aria-hidden="true" />
                <h2 className="text-sm font-bold text-white">AI Coach</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Close coach preview"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="p-4 space-y-3.5">
              <p className="text-sm text-slate-600 leading-relaxed">
                Practice conversations, get structured grammar corrections, or translate photos right away.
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
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-13 h-13 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-[0_10px_28px_-6px_rgba(79,70,229,0.65)] ring-4 ring-white flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        aria-label={isOpen ? "Close AI Coach button" : "Open AI Coach shortcut"}
      >
        {isOpen ? (
          <X size={22} aria-hidden="true" />
        ) : (
          <MessageSquare size={21} aria-hidden="true" />
        )}
      </motion.button>
    </div>
  );
};

export default FloatingAI;
