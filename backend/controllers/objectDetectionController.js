const { generateJSON, formatGeminiError } = require('../services/geminiService');
const { recordLearningActivity } = require('../utils/progressHelper');
const { isValidImageMimeType, sanitizeString, validateLanguage } = require('../utils/validation');

const detectObjects = async (req, res) => {
  try {
    const { imageBase64, imageMimeType = 'image/jpeg', targetLanguage = 'Spanish' } = req.body || {};

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ success: false, message: 'Image data is required.' });
    }
    if (imageBase64.length > 5_500_000) {
      return res.status(400).json({ success: false, message: 'Image is too large (max 4MB).' });
    }
    if (!isValidImageMimeType(imageMimeType)) {
      return res.status(400).json({
        success: false,
        message: 'Unsupported image format. Please use JPEG, PNG, WebP, or GIF.',
      });
    }

    const validLang = validateLanguage(targetLanguage, null);
    if (!validLang) {
      return res.status(400).json({ success: false, message: 'Unsupported target language.' });
    }

    const systemInstruction = `
You are a visual vocabulary tutor for LinguaCoach.
Identify up to 3 clearly visible real-world objects in the image.
Return STRICT JSON matching this schema (no markdown, no extra text):
{
  "detectedObjects": [
    {
      "objectName": "Short English name of the object",
      "targetWord": "Word in ${validLang}",
      "hindiTranslation": "Hindi word (optional helpful gloss)",
      "pronunciation": "Simple phonetic pronunciation guide",
      "example": "A natural short sentence using the word in ${validLang}",
      "exampleTranslation": "English translation of the example",
      "quiz": {
        "question": "A short multiple-choice question testing this word",
        "options": ["Option A", "Option B", "Option C"],
        "correctAnswer": "Exact matching option string"
      }
    }
  ]
}
`.trim();

    const aiData = await generateJSON({
      systemInstruction,
      contents: [
        {
          role: 'user',
          parts: [
            { text: `Identify the visible objects and teach their names in ${validLang}.` },
            { inlineData: { data: imageBase64, mimeType: imageMimeType.toLowerCase() } },
          ],
        },
      ],
    });

    const detectedObjects = Array.isArray(aiData.detectedObjects)
      ? aiData.detectedObjects.slice(0, 3).map((obj) => ({
          objectName: sanitizeString(obj.objectName, 80) || 'Object',
          targetWord: sanitizeString(obj.targetWord, 120) || '',
          hindiTranslation: sanitizeString(obj.hindiTranslation, 120) || '',
          pronunciation: sanitizeString(obj.pronunciation, 120) || '',
          example: sanitizeString(obj.example, 300) || '',
          exampleTranslation: sanitizeString(obj.exampleTranslation, 300) || '',
          quiz:
            obj.quiz && obj.quiz.question && Array.isArray(obj.quiz.options) && obj.quiz.options.length >= 2
              ? {
                  question: sanitizeString(obj.quiz.question, 250),
                  options: obj.quiz.options.map((o) => sanitizeString(String(o), 100)).filter(Boolean).slice(0, 4),
                  correctAnswer: sanitizeString(obj.quiz.correctAnswer, 100),
                }
              : null,
        }))
      : [];

    if (detectedObjects.length === 0) {
      return res.status(422).json({
        success: false,
        message: 'Could not identify clear objects in this photo. Try a brighter, closer shot.',
      });
    }

    if (req.user?.id) {
      await recordLearningActivity({
        userId: req.user.id,
        targetLanguage: validLang,
        xpEarned: 10,
        statIncrements: { objectsDetected: detectedObjects.length },
        skillUpdates: { vocabulary: 75 },
        minutesStudied: 2,
      });
    }

    return res.json({
      success: true,
      data: { detectedObjects },
    });
  } catch (error) {
    const formatted = formatGeminiError(error);
    return res.status(formatted.status).json({ success: false, message: formatted.message });
  }
};

const analyzeDrawing = async (req, res) => {
  try {
    const { imageBase64, imageMimeType = 'image/png', targetLanguage = 'Spanish' } = req.body || {};

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ success: false, message: 'Drawing image data is required.' });
    }
    if (imageBase64.length > 5_500_000) {
      return res.status(400).json({ success: false, message: 'Drawing image is too large.' });
    }
    if (!isValidImageMimeType(imageMimeType)) {
      return res.status(400).json({
        success: false,
        message: 'Unsupported image format. Please use PNG or JPEG.',
      });
    }

    const validLang = validateLanguage(targetLanguage, null);
    if (!validLang) {
      return res.status(400).json({ success: false, message: 'Unsupported target language.' });
    }

    const systemInstruction = `
You are a friendly "Sketch & Learn" language tutor for LinguaCoach.
Guess what the user drew and teach that word in ${validLang}.
Return STRICT JSON matching this schema (no markdown, no extra text):
{
  "encouragement": "Short encouraging remark about the drawing",
  "detectedObjects": [
    {
      "objectName": "Best English guess of the drawing",
      "targetWord": "Word in ${validLang}",
      "hindiTranslation": "Hindi word (optional helpful gloss)",
      "pronunciation": "Simple phonetic pronunciation guide",
      "example": "A natural short sentence in ${validLang}",
      "exampleTranslation": "English translation of the example",
      "quiz": {
        "question": "A short multiple-choice question testing this word",
        "options": ["Option A", "Option B", "Option C"],
        "correctAnswer": "Exact matching option string"
      }
    }
  ]
}
`.trim();

    const aiData = await generateJSON({
      systemInstruction,
      contents: [
        {
          role: 'user',
          parts: [
            { text: `Guess what I drew and teach the word in ${validLang}.` },
            { inlineData: { data: imageBase64, mimeType: imageMimeType.toLowerCase() } },
          ],
        },
      ],
    });

    const detectedObjects = Array.isArray(aiData.detectedObjects)
      ? aiData.detectedObjects.slice(0, 1).map((obj) => ({
          objectName: sanitizeString(obj.objectName, 80) || 'Sketch',
          targetWord: sanitizeString(obj.targetWord, 120) || '',
          hindiTranslation: sanitizeString(obj.hindiTranslation, 120) || '',
          pronunciation: sanitizeString(obj.pronunciation, 120) || '',
          example: sanitizeString(obj.example, 300) || '',
          exampleTranslation: sanitizeString(obj.exampleTranslation, 300) || '',
          quiz:
            obj.quiz && obj.quiz.question && Array.isArray(obj.quiz.options) && obj.quiz.options.length >= 2
              ? {
                  question: sanitizeString(obj.quiz.question, 250),
                  options: obj.quiz.options.map((o) => sanitizeString(String(o), 100)).filter(Boolean).slice(0, 4),
                  correctAnswer: sanitizeString(obj.quiz.correctAnswer, 100),
                }
              : null,
        }))
      : [];

    if (detectedObjects.length === 0) {
      return res.status(422).json({
        success: false,
        message: 'Could not recognize the sketch. Try drawing a little larger and clearer.',
      });
    }

    if (req.user?.id) {
      await recordLearningActivity({
        userId: req.user.id,
        targetLanguage: validLang,
        xpEarned: 10,
        statIncrements: { objectsDetected: 1 },
        skillUpdates: { vocabulary: 75 },
        minutesStudied: 2,
      });
    }

    return res.json({
      success: true,
      data: {
        encouragement: sanitizeString(aiData.encouragement, 200) || 'Nice sketch!',
        detectedObjects,
      },
    });
  } catch (error) {
    const formatted = formatGeminiError(error);
    return res.status(formatted.status).json({ success: false, message: formatted.message });
  }
};

module.exports = { detectObjects, analyzeDrawing };
