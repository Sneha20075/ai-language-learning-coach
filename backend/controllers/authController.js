const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { getOrCreateProgress } = require('../utils/progressHelper');
const {
  ALLOWED_LEVELS,
  MIN_PASSWORD_LENGTH,
  isValidEmail,
  isValidPassword,
  sanitizeString,
  validateLanguage,
} = require('../utils/validation');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

function formatUserResponse(user, progress, includeToken = false) {
  const payload = {
    _id: user._id,
    name: user.name,
    email: user.email,
    nativeLanguage: user.nativeLanguage,
    targetLanguage: user.targetLanguage,
    proficiencyLevel: user.proficiencyLevel,
    role: user.role || 'user',
    totalXP: progress ? progress.totalXP : user.totalXP || 0,
    level: progress ? progress.level : Math.floor((user.totalXP || 0) / 100) + 1,
    streak: progress ? progress.currentStreak : user.streak || 0,
  };
  if (includeToken) {
    payload.token = generateToken(user._id);
  }
  return payload;
}

// @desc    Register new user
const registerUser = async (req, res) => {
  try {
    const name = sanitizeString(req.body?.name, 80);
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const password = req.body?.password;
    const nativeLang = validateLanguage(req.body?.nativeLanguage || 'English', null);
    const targetLang = validateLanguage(req.body?.targetLanguage || 'Spanish', null);

    if (!name || name.length < 2) {
      return res.status(400).json({ success: false, message: 'Name must be at least 2 characters long.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    if (!isValidPassword(password)) {
      return res.status(400).json({
        success: false,
        message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
      });
    }
    if (!nativeLang || !targetLang) {
      return res.status(400).json({ success: false, message: 'Please select a supported language.' });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      name,
      email,
      password,
      nativeLanguage: nativeLang,
      targetLanguage: targetLang,
    });

    const progress = await getOrCreateProgress(user._id, targetLang);

    return res.status(201).json({
      success: true,
      data: formatUserResponse(user, progress, true),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not create account. Please try again.' });
  }
};

// @desc    Login user
const loginUser = async (req, res) => {
  try {
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const password = req.body?.password;

    if (!isValidEmail(email) || typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email and password.' });
    }

    const user = await User.findOne({ email });
    if (user && (await bcrypt.compare(password, user.password))) {
      const progress = await getOrCreateProgress(user._id, user.targetLanguage);
      return res.json({
        success: true,
        data: formatUserResponse(user, progress, true),
      });
    }

    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not log in. Please try again.' });
  }
};

// @desc    Get user profile
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    const progress = await getOrCreateProgress(user._id, user.targetLanguage);
    return res.json({ success: true, data: formatUserResponse(user, progress, false) });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not fetch profile.' });
  }
};

// @desc    Update user profile
const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (req.body?.name !== undefined) {
      const cleanName = sanitizeString(req.body.name, 80);
      if (cleanName.length < 2) {
        return res.status(400).json({ success: false, message: 'Name must be at least 2 characters long.' });
      }
      user.name = cleanName;
    }

    if (req.body?.nativeLanguage !== undefined) {
      const validNative = validateLanguage(req.body.nativeLanguage, null);
      if (!validNative) {
        return res.status(400).json({ success: false, message: 'Unsupported native language.' });
      }
      user.nativeLanguage = validNative;
    }

    if (req.body?.targetLanguage !== undefined) {
      const validTarget = validateLanguage(req.body.targetLanguage, null);
      if (!validTarget) {
        return res.status(400).json({ success: false, message: 'Unsupported target language.' });
      }
      user.targetLanguage = validTarget;
    }

    if (req.body?.proficiencyLevel !== undefined) {
      if (!ALLOWED_LEVELS.includes(req.body.proficiencyLevel)) {
        return res.status(400).json({ success: false, message: 'Invalid proficiency level.' });
      }
      user.proficiencyLevel = req.body.proficiencyLevel;
    }

    if (req.body?.password !== undefined && req.body.password !== '') {
      if (!isValidPassword(req.body.password)) {
        return res.status(400).json({
          success: false,
          message: `New password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
        });
      }
      user.password = req.body.password;
    }

    const updatedUser = await user.save();
    const progress = await getOrCreateProgress(updatedUser._id, updatedUser.targetLanguage);

    return res.json({
      success: true,
      data: formatUserResponse(updatedUser, progress, true),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not update profile.' });
  }
};

module.exports = { registerUser, loginUser, getUserProfile, updateUserProfile };
