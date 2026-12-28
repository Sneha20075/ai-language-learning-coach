import { useState, useEffect, useRef, useCallback } from "react";
import {
  Camera,
  VideoOff,
  Pencil,
  Eraser,
  Trash2,
  Loader2,
  Volume2,
  CheckCircle2,
  XCircle,
  Upload,
} from "lucide-react";
import { toast } from "react-toastify";
import { api, getApiError } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import LanguageSwitcher from "../components/LanguageSwitcher";

const TAB_CAMERA = "camera";
const TAB_DRAW = "draw";

function ObjectDetection() {
  const { targetLanguage } = useAuth();

  const [activeTab, setActiveTab] = useState(TAB_CAMERA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});

  // Camera refs — track MediaStream in a ref so cleanup ALWAYS stops tracks reliably
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);

  // Drawing refs
  const drawCanvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState("pencil");
  const [brushSize, setBrushSize] = useState(6);
  const [brushColor, setBrushColor] = useState("#0f172a");

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = s;
      if (videoRef.current) {
        videoRef.current.srcObject = s;
      }
      setCameraActive(true);
      setError("");
    } catch {
      setCameraActive(false);
      setError("Camera access was denied or unavailable. You can upload a photo or use the Sketch tab.");
    }
  }, [stopCamera]);

  // Stop camera cleanly on tab switch AND page unmount
  useEffect(() => {
    if (activeTab === TAB_CAMERA) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [activeTab, startCamera, stopCamera]);

  // Init draw canvas
  useEffect(() => {
    if (activeTab === TAB_DRAW && drawCanvasRef.current) {
      const canvas = drawCanvasRef.current;
      const ctx = canvas.getContext("2d");
      canvas.width = 800;
      canvas.height = 450;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }, [activeTab]);

  const sendForDetection = async (base64, mimeType) => {
    setLoading(true);
    setError("");
    setResults(null);
    setQuizAnswers({});
    try {
      const res = await api.post("/api/object-detection/detect", {
        imageBase64: base64,
        imageMimeType: mimeType,
        targetLanguage,
      });
      if (res.data?.success && res.data.data) {
        setResults(res.data.data);
      }
    } catch (err) {
      const msg = getApiError(err, "Could not analyze image. Please try again.");
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const captureAndDetect = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext("2d").drawImage(video, 0, 0);
    const base64 = canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
    sendForDetection(base64, "image/jpeg");
  };

  const handleUploadFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      toast.error("Please upload a JPEG, PNG, WebP, or GIF image.");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = String(reader.result || "");
      const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
      sendForDetection(base64, file.type);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const getCoordinates = (e) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const point = e.touches?.[0] || e;
    return {
      x: (point.clientX - rect.left) * scaleX,
      y: (point.clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = tool === "eraser" ? "#FFFFFF" : brushColor;
    setIsDrawing(true);
    if (e.cancelable) e.preventDefault();
  };

  const draw = (e) => {
    if (!isDrawing || !drawCanvasRef.current) return;
    const ctx = drawCanvasRef.current.getContext("2d");
    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    if (e.cancelable) e.preventDefault();
  };

  const stopDrawing = () => setIsDrawing(false);

  const clearCanvas = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setResults(null);
  };

  const analyzeDrawing = async () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    setLoading(true);
    setError("");
    setResults(null);
    setQuizAnswers({});
    const base64 = canvas.toDataURL("image/png").split(",")[1];
    try {
      const res = await api.post("/api/object-detection/analyze-drawing", {
        imageBase64: base64,
        imageMimeType: "image/png",
        targetLanguage,
      });
      if (res.data?.success && res.data.data) {
        setResults(res.data.data);
      }
    } catch (err) {
      const msg = getApiError(err, "Could not analyze sketch. Please try again.");
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const speak = (text) => {
    if ("speechSynthesis" in window && text) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
  };

  return (
    <div className="page-shell">
      <div className="page-container space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold text-slate-900">Photo Translator</h1>
            <p className="text-sm text-slate-600">
              Capture a photo, upload an image, or sketch an object to learn its{" "}
              <span className="font-semibold text-slate-900">{targetLanguage}</span> name and take a quick quiz.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher id="photo-language-switcher" />
            <div className="inline-flex rounded-xl border border-slate-300 bg-white p-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab(TAB_CAMERA);
                  setResults(null);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition cursor-pointer ${
                  activeTab === TAB_CAMERA
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Camera
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab(TAB_DRAW);
                  setResults(null);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition cursor-pointer ${
                  activeTab === TAB_DRAW
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Sketch
              </button>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Input Panel */}
          <div className="lg:col-span-7 card space-y-4">
            {activeTab === TAB_CAMERA ? (
              <>
                <div className="relative aspect-video bg-slate-900 rounded-2xl overflow-hidden">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />
                  {!cameraActive && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-slate-300">
                      <VideoOff size={36} aria-hidden="true" />
                      <p className="text-sm">Camera is not active.</p>
                      <button type="button" onClick={startCamera} className="btn-primary">
                        Enable camera
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={captureAndDetect}
                    disabled={!cameraActive || loading}
                    className="btn-primary"
                  >
                    {loading ? (
                      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Camera size={16} aria-hidden="true" />
                    )}
                    Capture & translate
                  </button>
                  <label className="btn-secondary cursor-pointer">
                    <Upload size={16} aria-hidden="true" />
                    Upload photo
                    <input
                      type="file"
                      className="hidden"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleUploadFile}
                    />
                  </label>
                  {cameraActive && (
                    <button type="button" onClick={stopCamera} className="btn-secondary">
                      Stop camera
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="border-2 border-slate-300 rounded-2xl overflow-hidden bg-white">
                  <canvas
                    ref={drawCanvasRef}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    aria-label="Drawing canvas"
                    className="w-full aspect-video cursor-crosshair touch-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTool("pencil")}
                      className={tool === "pencil" ? "btn-primary !py-2" : "btn-secondary !py-2"}
                    >
                      <Pencil size={15} aria-hidden="true" />
                      Pencil
                    </button>
                    <button
                      type="button"
                      onClick={() => setTool("eraser")}
                      className={tool === "eraser" ? "btn-primary !py-2" : "btn-secondary !py-2"}
                    >
                      <Eraser size={15} aria-hidden="true" />
                      Eraser
                    </button>
                    <button
                      type="button"
                      onClick={clearCanvas}
                      className="btn-secondary !py-2 text-rose-700"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      Clear
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <label htmlFor="brush-size" className="text-xs font-medium text-slate-600">
                      Size {brushSize}px
                    </label>
                    <input
                      id="brush-size"
                      type="range"
                      min="2"
                      max="20"
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="w-24 accent-indigo-600"
                    />
                    <div className="flex items-center gap-1.5">
                      {["#0f172a", "#4f46e5", "#059669", "#dc2626"].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            setBrushColor(c);
                            setTool("pencil");
                          }}
                          aria-label={`Select brush color ${c}`}
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                            brushColor === c && tool === "pencil"
                              ? "border-slate-900 scale-110"
                              : "border-transparent"
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={analyzeDrawing}
                  disabled={loading}
                  className="btn-primary w-full sm:w-auto"
                >
                  {loading ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  ) : null}
                  Analyze sketch
                </button>
              </>
            )}

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700"
              >
                {error}
              </div>
            )}
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-5 space-y-4">
            {loading && (
              <div className="card text-center py-12 space-y-3">
                <Loader2
                  size={28}
                  className="text-indigo-600 animate-spin mx-auto"
                  aria-hidden="true"
                />
                <p className="text-sm text-slate-600">Analyzing image with Gemini...</p>
              </div>
            )}

            {!loading && !results && (
              <div className="card text-center py-12 space-y-2 border-dashed border-slate-300">
                <Camera size={28} className="text-slate-400 mx-auto" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-700">No scan results yet</p>
                <p className="text-sm text-slate-500">
                  Capture a photo, upload an image, or draw a sketch to translate it.
                </p>
              </div>
            )}

            {!loading && results && (
              <div className="space-y-4">
                {results.encouragement && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm font-medium text-emerald-900">
                    {results.encouragement}
                  </div>
                )}

                {(results.detectedObjects || []).map((obj, idx) => (
                  <div key={idx} className="card space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {obj.objectName}
                        </div>
                        <h2 className="text-2xl font-bold text-indigo-700 mt-0.5">
                          {obj.targetWord || obj.objectName}
                        </h2>
                        {obj.pronunciation && (
                          <div className="text-sm text-slate-600">/{obj.pronunciation}/</div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => speak(obj.targetWord || obj.objectName)}
                        className="p-2 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 cursor-pointer shrink-0"
                        aria-label={`Listen to ${obj.targetWord || obj.objectName}`}
                      >
                        <Volume2 size={18} aria-hidden="true" />
                      </button>
                    </div>

                    {obj.hindiTranslation && (
                      <div className="text-sm text-slate-700">
                        <span className="font-semibold">Hindi: </span>
                        {obj.hindiTranslation}
                      </div>
                    )}

                    {obj.example && (
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-sm">
                        <div className="font-semibold text-slate-900">{obj.example}</div>
                        {obj.exampleTranslation && (
                          <div className="text-slate-600">{obj.exampleTranslation}</div>
                        )}
                      </div>
                    )}

                    {/* Quick Quiz Question returned by backend JSON */}
                    {obj.quiz?.question && Array.isArray(obj.quiz.options) && (
                      <div className="pt-3 border-t border-slate-200 space-y-2.5">
                        <div className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                          Quick Quiz
                        </div>
                        <p className="text-sm font-semibold text-slate-900">{obj.quiz.question}</p>
                        <div className="space-y-2">
                          {obj.quiz.options.map((opt) => {
                            const chosen = quizAnswers[idx] === opt;
                            const answered = quizAnswers[idx] !== undefined;
                            const correct = opt === obj.quiz.correctAnswer;
                            let style = "bg-white border-slate-300 text-slate-800 hover:bg-slate-50";
                            if (answered) {
                              if (correct) {
                                style = "bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold";
                              } else if (chosen) {
                                style = "bg-rose-50 border-rose-500 text-rose-900 font-semibold";
                              } else {
                                style = "bg-slate-50 border-slate-200 text-slate-500";
                              }
                            }
                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={answered}
                                onClick={() =>
                                  setQuizAnswers((prev) => ({ ...prev, [idx]: opt }))
                                }
                                className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm flex items-center justify-between gap-2 transition cursor-pointer disabled:cursor-default ${style}`}
                              >
                                <span>{opt}</span>
                                {answered && correct && (
                                  <CheckCircle2
                                    size={16}
                                    className="text-emerald-600 shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                                {answered && chosen && !correct && (
                                  <XCircle
                                    size={16}
                                    className="text-rose-600 shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ObjectDetection;
