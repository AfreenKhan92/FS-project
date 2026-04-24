import { User } from "../models/user-models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import {
  sendEmail,
  forgotPasswordMailgenContent,
  emailVerificationMailgenContent,
} from "../utils/mail.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import logger from "../utils/logger.js";

// 🔐 Generate Tokens
const generateAccessAndRefreshTokens = async (userId) => {
  try {
    const user = await User.findById(userId);

    const accessToken = await user.generateAccessToken();
    const refreshToken = await user.generateRefreshToken();

    user.refreshToken = refreshToken;

    logger.info(`Refresh token generated for user: ${userId}`);

    await user.save({ validateBeforeSave: false });

    return { accessToken, refreshToken };
  } catch (error) {
    logger.error(`Token generation failed: ${error.message}`);
    throw new ApiError(500, "Error while generating tokens");
  }
};

// 📝 Register
const registerUser = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    logger.warn("Registration failed - missing fields");
    throw new ApiError(400, "All fields are required");
  }

  const existedUser = await User.findOne({
    $or: [{ email }, { username }],
  });

  if (existedUser) {
    logger.warn(`Registration conflict for email/username: ${email}`);
    throw new ApiError(409, "User already exists");
  }

  const user = await User.create({
    username,
    email,
    password,
    isEmailVerified: false,
  });

  logger.info(`User registered: ${user._id}`);

  // Email verification token
  const verificationToken = crypto.randomBytes(32).toString("hex");

  const hashedToken = crypto
    .createHash("sha256")
    .update(verificationToken)
    .digest("hex");

  user.emailVerificationToken = hashedToken;
  user.emailVerificationExpiry = Date.now() + 24 * 60 * 60 * 1000;

  await user.save({ validateBeforeSave: false });

  const verificationUrl = `${req.protocol}://${req.get(
    "host"
  )}/api/v1/auth/verify-email/${verificationToken}`;

  logger.info(`Sending verification email to: ${user.email}`);

  await sendEmail({
    email: user.email,
    subject: "Please verify your email",
    mailgenContent: emailVerificationMailgenContent(
      user.username,
      verificationUrl
    ),
  });

  const createdUser = await User.findById(user._id).select(
    "-password -refreshToken -emailVerificationToken -emailVerificationExpiry"
  );

  return res.status(201).json(
    new ApiResponse(
      201,
      { user: createdUser },
      "User registered. Please verify your email."
    )
  );
});

// 🔑 Login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  logger.info(`Login attempt: ${email}`);

  if (!email) {
    throw new ApiError(400, "Email is required");
  }

  const user = await User.findOne({ email });

  if (!user) {
    logger.warn(`User not found: ${email}`);
    throw new ApiError(404, "User not found");
  }

  if (!user.isEmailVerified) {
    logger.warn(`Unverified login attempt: ${email}`);
    throw new ApiError(403, "Verify email first");
  }

  const isPasswordCorrect = await user.isPasswordCorrect(password);

  if (!isPasswordCorrect) {
    logger.warn(`Invalid password attempt: ${email}`);
    throw new ApiError(401, "Invalid credentials");
  }

  const { accessToken, refreshToken } =
    await generateAccessAndRefreshTokens(user._id);

  const LoggedinUser = await User.findById(user._id).select(
    "-password -refreshToken -emailVerificationToken -emailVerificationExpiry"
  );

  logger.info(`User logged in: ${user._id}`);

  const options = {
    httpOnly: true,
    secure: false,
  };

  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
      new ApiResponse(
        200,
        { user: LoggedinUser, accessToken, refreshToken },
        "Login successful"
      )
    );
});

// 🚪 Logout
const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, {
    $set: { refreshToken: "" },
  });

  logger.info(`User logged out: ${req.user._id}`);

  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponse(200, {}, "Logged out successfully"));
});

// 👤 Current User
const getCurrentUser = asyncHandler(async (req, res) => {
  logger.info(`Fetched current user: ${req.user._id}`);

  return res.status(200).json(
    new ApiResponse(200, { user: req.user }, "User fetched successfully")
  );
});

// ✅ Verify Email
const verifyEmail = asyncHandler(async (req, res) => {
  const { verificationToken } = req.params;

  const hashedToken = crypto
    .createHash("sha256")
    .update(verificationToken)
    .digest("hex");

  const user = await User.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpiry: { $gt: Date.now() },
  });

  if (!user) {
    logger.warn("Invalid verification token");
    throw new ApiError(400, "Invalid or expired token");
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpiry = undefined;

  await user.save({ validateBeforeSave: false });

  logger.info(`Email verified: ${user._id}`);

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Email verified"));
});

// 🔁 Resend Email Verification
const resendEmailVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    logger.error(`User not found: ${req.user._id}`);
    throw new ApiError(404, "User not found with the provided email");
  }

  if (user.isEmailVerified) {
    logger.warn(`Email already verified for user: ${user._id}`);
    throw new ApiError(400, "Email is already verified");
  }

  // Generate token
  const verificationToken = crypto.randomBytes(32).toString("hex");

  user.emailVerificationToken = verificationToken;
  await user.save();

  // Log success
  logger.info(`Verification token generated for user: ${user._id}`);

  return res.status(200).json(
    new ApiResponse(200, {}, "Verification email sent successfully")
  );
});


// 🔄 Refresh Token
const refreshAccessToken = asyncHandler(async (req, res) => {
  logger.info("Refresh token request");

  const incomingRefreshToken =
    req.cookies.refreshToken || req.body.refreshToken;

  if (!incomingRefreshToken) {
    throw new ApiError(401, "Refresh token required");
  }

  try {
    const decoded = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET
    );

    const user = await User.findById(decoded._id).select("+refreshToken");

    if (!user || user.refreshToken !== incomingRefreshToken) {
      logger.warn("Invalid refresh token attempt");
      throw new ApiError(401, "Invalid refresh token");
    }

    const { accessToken, refreshToken } =
      await generateAccessAndRefreshTokens(user._id);

    logger.info(`Token refreshed for user: ${user._id}`);

    return res
      .status(200)
      .cookie("accessToken", accessToken)
      .cookie("refreshToken", refreshToken)
      .json(new ApiResponse(200, { accessToken, refreshToken }, "Refreshed"));
  } catch (err) {
    logger.error(`Refresh token error: ${err.message}`);
    throw new ApiError(401, "Invalid or expired refresh token");
  }
});

// 🔐 Forgot Password
const forgotPasswordRequest = asyncHandler(async (req, res) => {
  const { email } = req.body;

  logger.info(`Password reset requested: ${email}`);

  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const { unhashedToken, hashedToken, tokenExpiry } =
    user.generateTemporaryToken();

  user.forgotPasswordToken = hashedToken;
  user.forgotPasswordExpiry = tokenExpiry;

  await user.save({ validateBeforeSave: false });

  await sendEmail({
    email: user.email,
    subject: "Password Reset",
    mailgenContent: forgotPasswordMailgenContent(
      user.username,
      `${process.env.FORGOT_PASSWORD_REDIRECT_URL}/${unhashedToken}`
    ),
  });

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Reset email sent"));
});

// 🔁 Reset Password
const resetForgotPassword = asyncHandler(async (req, res) => {
  const { resetToken } = req.params;
  const { newPassword } = req.body;

  const hashedToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  const user = await User.findOne({
    forgotPasswordToken: hashedToken,
    forgotPasswordExpiry: { $gt: Date.now() },
  });

  if (!user) {
    logger.warn("Invalid reset token");
    throw new ApiError(400, "Invalid or expired token");
  }

  user.password = newPassword;
  user.forgotPasswordToken = undefined;
  user.forgotPasswordExpiry = undefined;

  await user.save({ validateBeforeSave: false });

  logger.info(`Password reset: ${user._id}`);

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Password reset successful"));
});

// 🔒 Change Password
const changeCurrentPassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id);

  const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);

  if (!isPasswordCorrect) {
    logger.warn(`Wrong old password: ${req.user._id}`);
    throw new ApiError(400, "Invalid old password");
  }

  user.password = newPassword;
  await user.save({ validateBeforeSave: false });

  logger.info(`Password changed: ${req.user._id}`);

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Password changed"));
});

export {
  registerUser,
  login,
  logoutUser,
  getCurrentUser,
  verifyEmail,
  resendEmailVerification,
  refreshAccessToken,
  forgotPasswordRequest,
  resetForgotPassword,
  changeCurrentPassword,
};