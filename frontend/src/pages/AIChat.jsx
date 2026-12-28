import { useState, useEffect, useRef } from "react";
import { Send, ImagePlus, X, Mic, MicOff, Volume2, RotateCcw, Loader2 } from "lucide-react";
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
  text: "Hi! Write a message in your target language, ask a grammar question, or attach an image. I will reply, correct any mistakes, and explain why.",
  time: "",
};

function AIChat() {
  const { targetLanguage, syncStats } = useAuth();
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");
  const [imageData, setImageData] = useState(null); // { preview, base64, mimeType }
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
        mimeType: file.type, // Preserve the REAL MIME type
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
      {/* Sticky sub-toolbar — stays inside flex flow so it never overlaps messages */}
      <div className="shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 py-3">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                AI Coach
              </h1>
              <p className="text-xs text-slate-500">
                Remembers last 10 messages · {personality}
              </p>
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

          {/* Mobile-friendly controls */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
            <label htmlFor="chat-personality" className="sr-only">
              Coach personality
            </label>
            <select
              id="chat-personality"
              value={personality}
              onChange={(e) => setPersonality(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs sm:text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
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
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs sm:text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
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
              >
                <RotateCcw size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
        <div className="max-w-4xl mx-auto space-y-4">
          {messages.map((msg, idx) => {
            const isAI = msg.sender === "ai";
            return (
              <div
                key={idx}
                className={`flex flex-col ${isAI ? "items-start" : "items-end"} gap-1`}
              >
                <span className="text-xs font-medium text-slate-500 px-1">
                  {isAI ? "AI Coach" : "You"}
                  {msg.time ? ` · ${msg.time}` : ""}
                </span>

                <div
                  className={`max-w-[92%] sm:max-w-[80%] rounded-2xl px-4 py-3 space-y-3 text-sm leading-relaxed ${
                    isAI
                      ? "bg-white border border-slate-200 text-slate-900 shadow-sm"
                      : "bg-indigo-600 text-white"
                  }`}
                >
                  {msg.image && (
                    <img
                      src={msg.image}
                      alt="Uploaded context"
                      className="max-h-60 rounded-xl border border-black/10 object-contain"
                    />
                  )}

                  <div className="flex items-start justify-between gap-3">
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                    {isAI && (
                      <button
                        type="button"
                        onClick={() => speak(msg.text)}
                        className="p-1 text-slate-500 hover:text-indigo-600 shrink-0 cursor-pointer"
                        aria-label="Listen to coach reply"
                      >
                        <Volume2 size={16} aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {/* Structured Correction */}
                  {isAI && msg.hasCorrection && msg.correction && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1">
                      <div className="text-xs font-bold uppercase tracking-wide text-amber-800">
                        Correction
                      </div>
                      <p className="font-semibold">{msg.correction}</p>
                      {msg.explanation && <p className="text-amber-900">{msg.explanation}</p>}
                    </div>
                  )}

                  {isAI && msg.naturalPhrasing && (
                    <div className="text-xs sm:text-sm text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                      <span className="font-semibold text-slate-900">Natural phrasing: </span>
                      {msg.naturalPhrasing}
                    </div>
                  )}

                  {isAI && msg.dailyTip && (
                    <div className="text-xs text-indigo-800 bg-indigo-50 p-2.5 rounded-lg border border-indigo-200">
                      <span className="font-semibold">Tip: </span>
                      {msg.dailyTip}
                    </div>
                  )}

                  {isAI && msg.scores && (
                    <div className="flex flex-wrap gap-2 pt-1 text-xs font-medium text-slate-600">
                      <span className="px-2 py-0.5 rounded bg-slate-100">
                        Grammar: {msg.scores.grammar}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100">
                        Clarity: {msg.scores.clarity}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100">
                        Fluency: {msg.scores.fluency}
                      </span>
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
                        className="text-xs px-3 py-1.5 rounded-full bg-white border border-slate-300 text-slate-700 hover:border-indigo-400 hover:text-indigo-700 transition cursor-pointer"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-sm text-slate-600">
              <Loader2 size={16} className="animate-spin text-indigo-600" aria-hidden="true" />
              <span>AI Coach is thinking...</span>
            </div>
          )}

          {errorBanner && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-rose-800"
            >
              <span>{errorBanner}</span>
              {lastPayload && (
                <button
                  type="button"
                  onClick={() => sendRequest(lastPayload)}
                  className="btn-secondary !py-1.5 !px-3 !text-xs shrink-0"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          <div ref={chatEndRef} />
        </div>
      </div>

      {/* Composer Footer — stays in normal flex flow below messages */}
      <div className="shrink-0 bg-white border-t border-slate-200 px-4 sm:px-6 py-3">
        <div className="max-w-4xl mx-auto space-y-2.5">
          {messages.length === 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSubmit(null, s)}
                  className="whitespace-nowrap text-xs px-3 py-1.5 rounded-full bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 font-medium transition cursor-pointer"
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
                  className="w-16 h-16 object-cover rounded-xl border border-slate-200"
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
              <span className="text-xs text-slate-600">{imageData.mimeType}</span>
            </div>
          )}

          {isRecording && (
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-700">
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
              className="w-10 h-10 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-50 flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Attach an image"
            >
              <ImagePlus size={18} aria-hidden="true" />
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
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition cursor-pointer ${
                isRecording
                  ? "bg-indigo-600 border-indigo-600 text-white"
                  : "border-slate-300 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {isRecording ? (
                <MicOff size={18} aria-hidden="true" />
              ) : (
                <Mic size={18} aria-hidden="true" />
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
              placeholder={`Type a message in ${targetLanguage}...`}
              className="input-field flex-1"
            />

            <button
              type="submit"
              disabled={loading || (!input.trim() && !imageData)}
              aria-label="Send message"
              className="btn-primary !px-4 !py-2.5 shrink-0"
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
