import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  Send,
  ImagePlus,
  X,
  Mic,
  MicOff,
  Volume2,
  RotateCcw,
  Sparkles,
  Lightbulb,
  CheckCircle2,
  AlertCircle,
  Bot,
} from "lucide-react";
import { toast } from "react-toastify";
import { api, getApiError } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import LanguageSwitcher from "../components/LanguageSwitcher";

const PERSONALITIES = ["Friendly Buddy", "Strict Teacher", "Cyberpunk Mentor"];
const MODES = [
  "Casual Conversation",
  "Interview Roleplay",
  "Travel Scenario",
  "Grammar Audit",
];

const SUGGESTIONS = [
  "Check my sentence: I goes to school yesterday.",
  "Teach me how to order coffee politely.",
  "Start a short interview practice.",
  "Give me 3 useful daily phrases.",
];

const INITIAL_MESSAGE = {
  sender: "ai",
  text: "Hi! Write a message in your target language, ask a grammar question, or attach a photo. I will reply, point out any real mistakes, and explain why.",
  time: "",
};

function ScoreMiniBar({ label, value }) {
  const safeVal = Math.max(0, Math.min(100, Number(value) || 0));
  const color =
    safeVal >= 80 ? "bg-emerald-500" : safeVal >= 60 ? "bg-indigo-500" : "bg-amber-500";
  return (
    <div className="flex-1 min-w-[90px] space-y-1">
      <div className="flex justify-between text-xs font-medium text-slate-600">
        <span>{label}</span>
        <span className="font-mono font-semibold text-slate-900">{safeVal}</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-300 ${color}`} style={{ width: `${safeVal}%` }} />
      </div>
    </div>
  );
}

function AIChat() {
  const { targetLanguage, syncStats } = useAuth();
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");
  const [imageData, setImageData] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [personality, setPersonality] = useState("Friendly Buddy");
  const [mode, setMode] = useState("Casual Conversation");
  const [lastPayload, setLastPayload] = useState(null);

  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return undefined;

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
      setIsRecording(false);
    };
    recognition.onerror = () => {
      setIsRecording(false);
      toast.error("Voice input was interrupted.");
    };
    recognition.onend = () => setIsRecording(false);

    recognitionRef.current = recognition;
    return () => {
      try {
        recognition.stop();
      } catch {
        // Ignore stop errors on unmount
      }
    };
  }, []);

  const toggleRecording = () => {
    if (!recognitionRef.current) {
      toast.info("Voice input is not supported in this browser.");
      return;
    }
    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      setIsRecording(true);
      recognitionRef.current.start();
    }
  };

  const speak = (text) => {
    if ("speechSynthesis" in window && text) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Please select a JPEG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      toast.error("Image must be smaller than 4MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      setImageData({
        preview: result,
        base64,
        mimeType: file.type,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const sendRequest = async ({ promptText, attachedImage, historySnapshot }) => {
    setLoading(true);
    setErrorBanner("");
    setLastPayload({ promptText, attachedImage, historySnapshot });

    try {
      const res = await api.post("/api/ai/chat", {
        prompt: promptText,
        imageBase64: attachedImage?.base64 || null,
        imageMimeType: attachedImage?.mimeType || null,
        language: targetLanguage,
        personality,
        mode,
        history: historySnapshot.slice(-10).map((m) => ({
          sender: m.sender,
          text: m.text,
        })),
      });

      if (res.data?.success && res.data.data) {
        const d = res.data.data;
        const aiMessage = {
          sender: "ai",
          text: d.reply,
          hasCorrection: d.hasCorrection,
          correction: d.correction,
          explanation: d.explanation,
          naturalPhrasing: d.naturalPhrasing,
          suggestions: d.suggestions || [],
          dailyTip: d.dailyTip,
          scores: d.scores,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };
        setMessages((prev) => [...prev, aiMessage]);
        setLastPayload(null);

        if (typeof d.totalXP === "number") {
          syncStats({ totalXP: d.totalXP, streak: d.currentStreak });
        }
      }
    } catch (err) {
      const msg = getApiError(err, "AI coach could not respond. Please retry.");
      setErrorBanner(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e, overrideText) => {
    if (e) e.preventDefault();
    const promptText = (overrideText ?? input).trim();
    if ((!promptText && !imageData) || loading) return;

    const historySnapshot = messages;
    const attachedImage = imageData;

    const userMessage = {
      sender: "user",
      text: promptText || "(Sent an image)",
      image: attachedImage?.preview || null,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setImageData(null);

    await sendRequest({ promptText, attachedImage, historySnapshot });
  };

  const handleReset = () => {
    setMessages([INITIAL_MESSAGE]);
    setErrorBanner("");
    setLastPayload(null);
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-4rem)] bg-slate-50">
      {/* Studio Toolbar — in normal flex flow so messages never overlap */}
      <div className="shrink-0 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 sm:px-6 py-3">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-dark-panel text-emerald-400 flex items-center justify-center shadow-sm shrink-0">
                <Bot size={20} aria-hidden="true" />
              </div>
              <div>
                <h1 className="font-display text-base font-bold text-slate-900 leading-tight">
                  AI Coach
                </h1>
                <p className="text-xs text-slate-500">
                  {personality} · remembers last 10 messages
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="md:hidden btn-secondary !py-1.5 !px-3 !text-xs"
              aria-label="Reset conversation"
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset
            </button>
          </div>

          {/* Mobile-friendly Selectors */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
            <label htmlFor="chat-personality" className="sr-only">
              Coach personality
            </label>
            <select
              id="chat-personality"
              value={personality}
              onChange={(e) => setPersonality(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300/90 text-xs sm:text-sm font-medium text-slate-800 hover:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/15 cursor-pointer"
            >
              {PERSONALITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <label htmlFor="chat-mode" className="sr-only">
              Practice mode
            </label>
            <select
              id="chat-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300/90 text-xs sm:text-sm font-medium text-slate-800 hover:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/15 cursor-pointer"
            >
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <div className="col-span-2 sm:col-span-1 flex items-center gap-2">
              <LanguageSwitcher id="chat-language-switcher" className="flex-1 sm:flex-none" />
              <button
                type="button"
                onClick={handleReset}
                className="hidden md:inline-flex btn-secondary !py-2 !px-3"
                aria-label="Reset conversation"
                title="Reset conversation"
              >
                <RotateCcw size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Chat Stream */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 bg-dot-light/30">
        <div className="max-w-4xl mx-auto space-y-5">
          {messages.map((msg, idx) => {
            const isAI = msg.sender === "ai";
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className={`flex flex-col ${isAI ? "items-start" : "items-end"} gap-1.5`}
              >
                <span className="text-xs font-medium text-slate-500 px-1.5">
                  {isAI ? "AI Coach" : "You"}
                  {msg.time ? ` · ${msg.time}` : ""}
                </span>

                <div
                  className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-4 py-3.5 space-y-3 text-sm sm:text-[15px] leading-relaxed ${
                    isAI
                      ? "bg-white border border-slate-200/90 text-slate-900 rounded-tl-sm shadow-[0_2px_12px_-4px_rgba(15,23,42,0.08)]"
                      : "bg-gradient-to-br from-indigo-500 to-indigo-700 text-white rounded-tr-sm shadow-[0_6px_18px_-6px_rgba(79,70,229,0.5)]"
                  }`}
                >
                  {msg.image && (
                    <img
                      src={msg.image}
                      alt="Uploaded context"
                      className="max-h-60 rounded-xl border border-black/10 object-contain bg-white"
                    />
                  )}

                  <div className="flex items-start justify-between gap-3">
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                    {isAI && (
                      <button
                        type="button"
                        onClick={() => speak(msg.text)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 shrink-0 cursor-pointer transition"
                        aria-label="Listen to coach reply"
                      >
                        <Volume2 size={16} aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {/* Structured Correction */}
                  {isAI && msg.hasCorrection && msg.correction && (
                    <div className="p-3.5 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-950 space-y-1.5 text-sm">
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-800">
                        <CheckCircle2 size={14} aria-hidden="true" />
                        Correction
                      </div>
                      <p className="font-semibold text-slate-900">{msg.correction}</p>
                      {msg.explanation && (
                        <p className="text-amber-950/90 leading-relaxed">{msg.explanation}</p>
                      )}
                    </div>
                  )}

                  {isAI && msg.naturalPhrasing && (
                    <div className="text-sm text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200/90">
                      <span className="font-semibold text-slate-900">Natural phrasing: </span>
                      {msg.naturalPhrasing}
                    </div>
                  )}

                  {isAI && msg.dailyTip && (
                    <div className="flex items-start gap-2 text-sm text-indigo-900 bg-indigo-50/80 p-3 rounded-xl border border-indigo-200/80">
                      <Lightbulb size={16} className="text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        <strong className="font-semibold">Tip: </strong>
                        {msg.dailyTip}
                      </span>
                    </div>
                  )}

                  {isAI && msg.scores && (
                    <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-100">
                      <ScoreMiniBar label="Grammar" value={msg.scores.grammar} />
                      <ScoreMiniBar label="Clarity" value={msg.scores.clarity} />
                      <ScoreMiniBar label="Fluency" value={msg.scores.fluency} />
                    </div>
                  )}
                </div>

                {isAI && msg.suggestions?.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {msg.suggestions.map((s, sIdx) => (
                      <button
                        key={sIdx}
                        type="button"
                        onClick={() => handleSubmit(null, s)}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm px-3.5 py-1.5 rounded-full bg-white border border-slate-300 text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/60 hover:text-indigo-700 transition cursor-pointer shadow-sm"
                      >
                        <Sparkles size={12} aria-hidden="true" />
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            );
          })}

          {loading && (
            <div className="inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-white border border-slate-200 shadow-sm text-sm text-slate-600">
              <span className="inline-flex gap-1" aria-hidden="true">
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.25s]" />
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.12s]" />
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" />
              </span>
              <span>AI Coach is thinking...</span>
            </div>
          )}

          {errorBanner && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-rose-800 shadow-sm"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle size={18} className="text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorBanner}</span>
              </div>
              {lastPayload && (
                <button
                  type="button"
                  onClick={() => sendRequest(lastPayload)}
                  className="btn-secondary !py-1.5 !px-3.5 !text-xs shrink-0"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          <div ref={chatEndRef} />
        </div>
      </div>

      {/* Bottom Composer — normal flex flow, never overlaps messages */}
      <div className="shrink-0 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-4 sm:px-6 py-3.5">
        <div className="max-w-4xl mx-auto space-y-2.5">
          {messages.length === 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSubmit(null, s)}
                  className="whitespace-nowrap text-xs sm:text-sm px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 text-slate-700 hover:text-indigo-700 font-medium transition cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {imageData && (
            <div className="flex items-center gap-3">
              <div className="relative">
                <img
                  src={imageData.preview}
                  alt="Attached preview"
                  className="w-16 h-16 object-cover rounded-xl border border-slate-200 shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => setImageData(null)}
                  aria-label="Remove attached image"
                  className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </div>
              <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                {imageData.mimeType}
              </span>
            </div>
          )}

          {isRecording && (
            <div className="flex items-center gap-2.5 text-xs font-semibold text-indigo-700">
              <div className="voice-wave-container" aria-hidden="true">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="voice-bar" />
                ))}
              </div>
              <span>Listening... speak now.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <label
              className="w-11 h-11 rounded-xl border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-indigo-600 hover:border-indigo-300 flex items-center justify-center cursor-pointer shrink-0 transition"
              aria-label="Attach an image"
              title="Attach image"
            >
              <ImagePlus size={19} aria-hidden="true" />
              <input
                type="file"
                className="hidden"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageChange}
              />
            </label>

            <button
              type="button"
              onClick={toggleRecording}
              aria-label={isRecording ? "Stop voice input" : "Start voice input"}
              title={isRecording ? "Stop voice input" : "Voice input"}
              className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition cursor-pointer ${
                isRecording
                  ? "bg-indigo-600 border-indigo-600 text-white shadow-sm"
                  : "bg-white border-slate-300 text-slate-600 hover:bg-slate-50 hover:text-indigo-600 hover:border-indigo-300"
              }`}
            >
              {isRecording ? (
                <MicOff size={19} aria-hidden="true" />
              ) : (
                <Mic size={19} aria-hidden="true" />
              )}
            </button>

            <label htmlFor="chat-message-input" className="sr-only">
              Message
            </label>
            <input
              id="chat-message-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Message AI Coach in ${targetLanguage}...`}
              className="input-field flex-1 h-11"
            />

            <button
              type="submit"
              disabled={loading || (!input.trim() && !imageData)}
              aria-label="Send message"
              className="btn-primary h-11 !px-4 sm:!px-5 shrink-0"
            >
              <Send size={17} aria-hidden="true" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default AIChat;
