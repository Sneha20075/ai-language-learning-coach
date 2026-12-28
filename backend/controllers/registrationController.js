const Registration = require('../models/joinwait');
const { sanitizeString } = require('../utils/validation');

const ALLOWED_GRADES = new Set([
  'Beginner Student',
  'Collegiate',
  'Professional',
  'Academic',
  'Other',
]);

const createRegistration = async (req, res) => {
  try {
    const firstName = sanitizeString(req.body?.firstName, 60);
    const lastName = sanitizeString(req.body?.lastName, 60);
    const age = Number(req.body?.age);
    const grade = sanitizeString(req.body?.grade, 40);

    if (!firstName || firstName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your first name (at least 2 characters).',
      });
    }
    if (!Number.isInteger(age) || age < 10 || age > 120) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid age between 10 and 120.',
      });
    }
    if (!ALLOWED_GRADES.has(grade)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid learning level or status.',
      });
    }

    const newRegistration = new Registration({
      firstName,
      lastName,
      age,
      grade,
    });

    await newRegistration.save();

    return res.status(201).json({
      success: true,
      message: "You've been added to the waitlist.",
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again later.',
    });
  }
};

const getAllRegistrations = async (req, res) => {
  try {
    const all = await Registration.find().sort({ createdAt: -1 });
    return res.json({
      success: true,
      count: all.length,
      data: all,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Could not fetch registrations.',
    });
  }
};

module.exports = { createRegistration, getAllRegistrations };
