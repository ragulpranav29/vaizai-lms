const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ErrorResponse } = require('../middleware/errorHandler');
const logger = require('../config/logger');
const { emailQueue, addJob } = require('../queues/queue');



// Generate JWT Access Token
const generateAccessToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET || 'supersecretjwtkeyforaccesstokens12345!@#',
    { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
  );
};

// Generate JWT Refresh Token
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_REFRESH_SECRET || 'supersecretjwtkeyforrefreshtokens67890!@#',
    { expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d' }
  );
};

// Set token cookies helper
const setTokenCookies = (res, accessToken, refreshToken) => {
  const isProduction = process.env.NODE_ENV === 'production';
  
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    maxAge: 15 * 60 * 1000, // 15 minutes
  });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return next(new ErrorResponse('Email address is already registered.', 400));
    }

    // Generate email verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'student', // default student, allows role assignment in dev
      verificationToken,
      verified: false,
    });

    logger.info(`New user registered: ${user.email} (Verification Token: ${verificationToken})`);

    // Queue welcome/verification email using EmailQueue
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const verificationUrl = `${clientUrl}/verify-email/${verificationToken}`;
    await addJob(emailQueue, 'SendVerificationEmail', {
      to: user.email,
      subject: 'Verify your Smart LMS account',
      html: `<p>Welcome to Smart LMS! Please verify your email by clicking the link below:</p><a href="${verificationUrl}">${verificationUrl}</a>`
    });


    res.status(201).json({
      success: true,
      message: 'Registration successful. Please verify your email.',
      verificationToken, // return to allow student verification easily
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        verified: user.verified,
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate inputs
    if (!email || !password) {
      return next(new ErrorResponse('Please provide email and password', 400));
    }

    // Check for user
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return next(new ErrorResponse('Invalid email or password', 401));
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return next(new ErrorResponse('Invalid email or password', 401));
    }

    // Generate tokens
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Save refresh token to user session array in MongoDB
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    user.refreshTokens.push({ token: refreshToken, expiresAt });
    
    // Update lastLogin
    user.lastLogin = new Date();
    await user.save();

    // Set HTTP-Only cookies
    setTokenCookies(res, accessToken, refreshToken);

    logger.info(`User logged in successfully: ${user.email}`);

    res.status(200).json({
      success: true,
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        verified: user.verified,
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Refresh token rotation
// @route   POST /api/auth/refresh
// @access  Public
exports.refreshToken = async (req, res, next) => {
  try {
    let token = req.body.refreshToken || (req.cookies && req.cookies.refreshToken);

    if (!token) {
      return next(new ErrorResponse('Refresh token is required.', 400));
    }

    // Find user with this active refresh token
    const user = await User.findOne({ 'refreshTokens.token': token });
    if (!user) {
      return next(new ErrorResponse('Invalid refresh token.', 401));
    }

    // Find the token sub-document
    const tokenDoc = user.refreshTokens.find(t => t.token === token);
    
    // Check expiration
    if (new Date() > tokenDoc.expiresAt) {
      // Remove expired token
      user.refreshTokens = user.refreshTokens.filter(t => t.token !== token);
      await user.save();
      return next(new ErrorResponse('Refresh token has expired. Please login again.', 401));
    }

    // Verify JWT signature
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET || 'supersecretjwtkeyforrefreshtokens67890!@#');
    } catch (err) {
      // Token is invalid signature, clear it
      user.refreshTokens = user.refreshTokens.filter(t => t.token !== token);
      await user.save();
      return next(new ErrorResponse('Invalid refresh token signature.', 401));
    }

    // Rotate tokens - Generate new access and refresh tokens
    const newAccessToken = generateAccessToken(user._id);
    const newRefreshToken = generateRefreshToken(user._id);

    // Remove the used refresh token and push the new one
    user.refreshTokens = user.refreshTokens.filter(t => t.token !== token);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    user.refreshTokens.push({ token: newRefreshToken, expiresAt });
    await user.save();

    // Reset cookies
    setTokenCookies(res, newAccessToken, newRefreshToken);

    res.status(200).json({
      success: true,
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify email address
// @route   GET /api/auth/verify/:token
// @access  Public
exports.verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;

    const user = await User.findOne({ verificationToken: token });
    if (!user) {
      return next(new ErrorResponse('Invalid or expired verification token.', 400));
    }

    user.verified = true;
    user.verificationToken = undefined;
    await user.save();

    logger.info(`User email verified: ${user.email}`);

    res.status(200).json({
      success: true,
      message: 'Email verified successfully! You can now log in.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Request password reset token
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return next(new ErrorResponse('User with this email does not exist.', 404));
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes expiry

    await user.save();

    logger.info(`Password reset requested for ${email}. Token: ${resetToken}`);

    // Queue password reset email using EmailQueue
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/reset-password/${resetToken}`;
    await addJob(emailQueue, 'SendPasswordResetEmail', {
      to: user.email,
      subject: 'Password Reset Request',
      html: `<p>You requested a password reset. Click the link below to set a new password:</p><a href="${resetUrl}">${resetUrl}</a>`
    });


    res.status(200).json({
      success: true,
      message: 'Password reset token generated.',
      resetToken, // Return resetToken in dev to allow immediate simulation
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Confirm password reset
// @route   PUT /api/auth/reset-password/:token
// @access  Public
exports.resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      return next(new ErrorResponse('Invalid or expired reset token.', 400));
    }

    // Update password
    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.refreshTokens = []; // Clear all active sessions for security
    await user.save();

    logger.info(`Password reset successfully for ${user.email}`);

    res.status(200).json({
      success: true,
      message: 'Password reset successful! You can now log in.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user details
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Secure Logout
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res, next) => {
  try {
    const token = req.body.refreshToken || (req.cookies && req.cookies.refreshToken);

    if (token) {
      // Remove token from user's active sessions in DB
      await User.findByIdAndUpdate(req.user.id, {
        $pull: { refreshTokens: { token } }
      });
    }

    // Clear cookies
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');

    logger.info(`User logged out successfully: ${req.user.email}`);

    res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (error) {
    next(error);
  }
};
