import { Router } from "express";

import {
  registerUser,
  login,
  logoutUser,
  getCurrentUser,
  verifyEmail,
  resendEmailVerification,
  refreshAccessToken,
  forgotPasswordRequest,
  resetForgotPassword,
  changeCurrentPassword
} from "../controllers/auth-controllers.js";

import { validatorMiddleware } from "../middlewares/validator-middleware.js";

import {
  userLoginValidator,
  userRegisterValidator,
  userForgotPasswordValidator,
  userResetPasswordValidator
} from "../validators/index.js";

import { verifyJWT } from "../middlewares/auth-middleware.js";

const router = Router();


// 🌐 PUBLIC ROUTES
router.post(
  "/register",
  userRegisterValidator(),
  validatorMiddleware,
  registerUser
);

router.post(
  "/login",
  userLoginValidator(),
  validatorMiddleware,
  login
);

router.post("/refresh-token", refreshAccessToken);

router.get("/verify-email/:verificationToken", verifyEmail);

router.post(
  "/forgot-password",
  userForgotPasswordValidator(),
  validatorMiddleware,
  forgotPasswordRequest
);

router.post(
  "/reset-password/:resetToken",
  userResetPasswordValidator(),
  validatorMiddleware,
  resetForgotPassword
);


// 🔐 PRIVATE ROUTES
router.post("/logout", verifyJWT, logoutUser);

router.get("/current-user", verifyJWT, getCurrentUser);

router.post("/change-password", verifyJWT, changeCurrentPassword);

router.post(
  "/resend-email-verification",
  verifyJWT,
  resendEmailVerification
);


export default router;