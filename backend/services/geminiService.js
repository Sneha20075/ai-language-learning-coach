const { GoogleGenAI } = require('@google/genai');

const DEFAULT_MODEL = 'gemini-3.8-flash';
const REQUEST_TIMEOUT_MS = 20000;

let cachedClient = null;
let cachedKey = null;

function getModelName() {
  return (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
}

function isGeminiConfigured() {
  const key = process.env.GEMINI_API_KEY;
  return typeof key === 'string' && key.trim().length > 10;
}

function getClient() {
  if (!isGeminiConfigured()) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  const key = process.env.GEMINI_API_KEY.trim();
  if (!cachedClient || cachedKey !== key) {
    cachedClient = new GoogleGenAI({ apiKey: key });
    cachedKey = key;
  }
  return cachedClient;
}

function stripJsonFences(text) {
  return String(text || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function parseJsonSafe(rawText) {
  const cleaned = stripJsonFences(rawText);
  try {
    return JSON.parse(cleaned);
  } catch {
    const startObj = cleaned.indexOf('{');
    const startArr = cleaned.indexOf('[');
    const start =
      startObj === -1 ? startArr : startArr === -1 ? startObj : Math.min(startObj, startArr);
    const end = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('AI returned an invalid JSON response.');
  }
}

async function withTimeout(promise, ms = REQUEST_TIMEOUT_MS) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('AI request timed out. Please try again.')), ms);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Generates a structured JSON response from Gemini using @google/genai.
 */
async function generateJSON({ contents, systemInstruction, model = getModelName() }) {
  const ai = getClient();
  const config = {
    responseMimeType: 'application/json',
  };
  if (systemInstruction) {
    config.systemInstruction = systemInstruction;
  }

  const response = await withTimeout(
    ai.models.generateContent({
      model,
      contents,
      config,
    })
  );

  const text = response && typeof response.text === 'string' ? response.text : '';
  if (!text.trim()) {
    throw new Error('AI returned an empty response.');
  }
  return parseJsonSafe(text);
}

/**
 * Formats a Gemini API error into a safe, user-facing message (never leaks keys).
 */
function formatGeminiError(err) {
  const msg = String(err?.message || '');
  if (msg.includes('429') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('rate')) {
    return { status: 429, message: 'AI quota limit reached. Please wait a moment and try again.' };
  }
  if (msg.toLowerCase().includes('not configured') || msg.toLowerCase().includes('api key')) {
    return { status: 503, message: 'AI service is not configured. Add a valid GEMINI_API_KEY in backend/.env.' };
  }
  if (msg.toLowerCase().includes('timed out')) {
    return { status: 504, message: 'AI service timed out. Please retry.' };
  }
  return { status: 502, message: 'AI service is temporarily unavailable. Please try again.' };
}

module.exports = {
  getModelName,
  isGeminiConfigured,
  generateJSON,
  stripJsonFences,
  parseJsonSafe,
  formatGeminiError,
};
