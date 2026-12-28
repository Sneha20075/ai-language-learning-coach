const User = require('../models/User');
const { generateJSON, formatGeminiError } = require('../services/geminiService');
const { getOrCreateProgress, recordLearningActivity } = require('../utils/progressHelper');
const { isValidImageMimeType, sanitizeString, validateLanguage } = require('../utils/validation');

const PERSONALITY_INSTRUCTIONS = {
  'Friendly Buddy':
    'Be warm, encouraging, casual, and conversational. Praise effort clearly and explain grammar gently like a supportive friend.',
  'Strict Teacher':
    'Be formal, precise, and rigorous. Focus heavily on exact grammar, tense accuracy, punctuation, and formal register. Do not gloss over small mistakes.',
  'Cyberpunk Mentor':
    'Adopt a sharp, witty, futuristic mentor tone with subtle tech/street-smart flair (e.g., calling sentences "signals" or mistakes "glitches" occasionally). Keep every grammar correction crystal clear, accurate, and easy for a college student to understand—never let style obscure the lesson.',
};

const MODE_INSTRUCTIONS = {
  'Casual Conversation': 'Hold a natural back-and-forth conversation while gently correcting errors.',
  'Interview Roleplay': 'Stay in character as a professional interviewer asking realistic follow-up questions.',
  'Travel Scenario': 'Stay in character as a local host, waiter, ticket agent, or guide helping the learner navigate a travel scenario.',
  'Grammar Audit': 'Prioritize a detailed grammar, syntax, and natural-phrasing review of the learner message.',
};

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  const mapped = history
    .filter((item) => item && typeof item.text === 'string' && (item.sender === 'user' || item.sender === 'ai'))
    .slice(-10)
    .map((item) => ({
      role: item.sender === 'ai' ? 'model' : 'user',
      parts: [{ text: item.text.slice(0, 1200) }],
    }));
  // Gemini expects multi-turn history to start with a 'user' turn
  while (mapped.length > 0 && mapped[0].role === 'model') {
    mapped.shift();
  }
  return mapped;
}

function clampScore(value, fallback = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

const chatWithAI = async (req, res) => {
  try {
    const userId = req.user?.id;
    const prompt = sanitizeString(req.body?.prompt, 2000);
    const { imageBase64, imageMimeType, mode, language, personality, history } = req.body || {};

    if (!prompt && !imageBase64) {
      return res.status(400).json({ success: false, message: 'Please enter a message or attach an image.' });
    }

    if (imageBase64) {
      if (typeof imageBase64 !== 'string' || imageBase64.length > 5_500_000) {
        return res.status(400).json({ success: false, message: 'Image is invalid or too large (max 4MB).' });
      }
      if (!isValidImageMimeType(imageMimeType)) {
        return res.status(400).json({
          success: false,
          message: 'Unsupported image format. Please upload a JPEG, PNG, WebP, or GIF image.',
        });
      }
    }

    const user = userId ? await User.findById(userId).select('-password') : null;
    const validLang = validateLanguage(language || user?.targetLanguage || 'Spanish', null);
    if (!validLang) {
      return res.status(400).json({ success: false, message: 'Unsupported target language.' });
    }

    const selectedPersonality =
      Object.prototype.hasOwnProperty.call(PERSONALITY_INSTRUCTIONS, personality)
        ? personality
        : 'Friendly Buddy';
    const selectedMode =
      Object.prototype.hasOwnProperty.call(MODE_INSTRUCTIONS, mode)
        ? mode
        : 'Casual Conversation';

    let userContext = '';
    if (userId && user) {
      const progress = await getOrCreateProgress(userId, validLang);
      const recentMistakes = (progress.pastMistakes || [])
        .slice(-3)
        .map((m) => `${m.error} -> ${m.correction}`)
        .join('; ');

      userContext = [
        `Learner name: ${user.name}`,
        `Native language: ${user.nativeLanguage || 'English'}`,
        `Target language: ${validLang}`,
        `Proficiency level: ${user.proficiencyLevel || 'Beginner'}`,
        recentMistakes ? `Recent recurring mistakes: ${recentMistakes}` : 'Recent mistakes: none yet',
      ].join('\n');
    }

    const systemInstruction = `
You are LinguaCoach AI, a practical multilingual language coach.
Personality: ${selectedPersonality}
Personality direction: ${PERSONALITY_INSTRUCTIONS[selectedPersonality]}
Session mode: ${selectedMode}
Mode direction: ${MODE_INSTRUCTIONS[selectedMode]}

${userContext}

Always respond with STRICT JSON matching this exact schema (no markdown fences, no extra keys):
{
  "reply": "Your main response in ${validLang} (or mixed with native language explanations if helpful for beginners). Keep it concise and engaging.",
  "hasCorrection": true or false,
  "correction": "Corrected version of the learner's sentence, or null if no mistake",
  "explanation": "Short, clear explanation of why the correction helps, or null if no mistake",
  "naturalPhrasing": "A more natural native-speaker way to express the same idea, or null",
  "suggestions": ["Up to 2 short follow-up practice ideas"],
  "dailyTip": "One brief, useful ${validLang} tip",
  "scores": {
    "grammar": 0-100,
    "clarity": 0-100,
    "fluency": 0-100
  }
}

Only set "hasCorrection": true if the learner actually made a grammar, spelling, vocabulary, or phrasing mistake. Never invent mistakes.
`.trim();

    const conversationContents = sanitizeHistory(history);
    const currentParts = [
      {
        text: prompt || 'Please examine the attached image and help me describe it and learn vocabulary in my target language.',
      },
    ];

    if (imageBase64) {
      currentParts.push({
        inlineData: {
          data: imageBase64,
          mimeType: imageMimeType.toLowerCase(),
        },
      });
    }

    conversationContents.push({
      role: 'user',
      parts: currentParts,
    });

    const aiData = await generateJSON({
      contents: conversationContents,
      systemInstruction,
    });

    const reply = sanitizeString(aiData.reply, 3000) || 'I could not generate a reply. Please try again.';
    const hasCorrection = Boolean(aiData.hasCorrection && aiData.correction);
    const correction = hasCorrection ? sanitizeString(aiData.correction, 500) : null;
    const explanation = hasCorrection ? sanitizeString(aiData.explanation, 600) : null;
    const naturalPhrasing = aiData.naturalPhrasing ? sanitizeString(aiData.naturalPhrasing, 500) : null;
    const suggestions = Array.isArray(aiData.suggestions)
      ? aiData.suggestions.map((s) => sanitizeString(String(s), 200)).filter(Boolean).slice(0, 3)
      : [];
    const dailyTip = aiData.dailyTip ? sanitizeString(aiData.dailyTip, 300) : null;

    const scores = {
      grammar: clampScore(aiData.scores?.grammar, 75),
      clarity: clampScore(aiData.scores?.clarity, 75),
      fluency: clampScore(aiData.scores?.fluency, 75),
    };
    const averageScore = Math.round((scores.grammar + scores.clarity + scores.fluency) / 3);

    let updatedProgress = null;
    if (userId) {
      updatedProgress = await recordLearningActivity({
        userId,
        targetLanguage: validLang,
        xpEarned: 10,
        statIncrements: { roleplaySessions: 1 },
        skillUpdates: {
          grammar: scores.grammar,
          speaking: scores.fluency,
          reading: scores.clarity,
        },
        roleplayScore: averageScore,
        mistake:
          hasCorrection && prompt
            ? {
                error: prompt,
                correction,
                explanation: explanation || '',
              }
            : null,
        minutesStudied: 2,
      });
    }

    return res.json({
      success: true,
      data: {
        reply,
        hasCorrection,
        correction,
        explanation,
        naturalPhrasing,
        suggestions,
        dailyTip,
        scores,
        xpEarned: userId ? 10 : 0,
        totalXP: updatedProgress?.totalXP,
        currentStreak: updatedProgress?.currentStreak,
      },
    });
  } catch (error) {
    const formatted = formatGeminiError(error);
    return res.status(formatted.status).json({
      success: false,
      message: formatted.message,
    });
  }
};

module.exports = { chatWithAI };
