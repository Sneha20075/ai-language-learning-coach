const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const ALLOWED_LANGUAGES = ['Spanish', 'French', 'German', 'Japanese', 'Hindi', 'English'];
const ALLOWED_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const MIN_PASSWORD_LENGTH = 8;

function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

function isValidPassword(password) {
  return typeof password === 'string' && password.length >= MIN_PASSWORD_LENGTH;
}

function isValidImageMimeType(mimeType) {
  return typeof mimeType === 'string' && ALLOWED_IMAGE_MIME_TYPES.has(mimeType.toLowerCase());
}

function sanitizeString(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function validateLanguage(language, fallback = 'Spanish') {
  if (typeof language !== 'string') return fallback;
  const trimmed = language.trim();
  const match = ALLOWED_LANGUAGES.find((l) => l.toLowerCase() === trimmed.toLowerCase());
  return match || null;
}

module.exports = {
  EMAIL_REGEX,
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_LANGUAGES,
  ALLOWED_LEVELS,
  MIN_PASSWORD_LENGTH,
  isValidEmail,
  isValidPassword,
  isValidImageMimeType,
  sanitizeString,
  validateLanguage,
};
