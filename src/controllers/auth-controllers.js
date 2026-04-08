import { User } from "../models/user-models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
// import { generateTemporaryToken } from "../utils/generate-token.js";
import { sendEmail, forgotPasswordMailgenContent,emailVerificationMailgenContent } from "../utils/mail.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const generateAccessAndRefreshTokens = async (userId) => {
  try {
    const user = await User.findById(userId);

    const accessToken = await user.generateAccessToken();
    const refreshToken = await user.generateRefreshToken();

    user.refreshToken = refreshToken;
    console.log("Generated Refresh Token:", refreshToken);
    await user.save({ validateBeforeSave: false });

    return { accessToken, refreshToken };

  } catch (error) {
    throw new ApiError(
      500,
      "Error while generating access and refresh tokens"
    );
  }
};


const registerUser = asyncHandler(async (req, res) => {

  const { username, email, password } = req.body;

  // check if fields exist
  if (!username || !email || !password) {
    throw new ApiError(400, "All fields are required");
  }

  // check if user already exists
  const existedUser = await User.findOne({
    $or: [{ email }, { username }]
  });

  if (existedUser) {
    throw new ApiError(
      409,
      "User with the provided email or username already exists"
    );
  }

  // create user
  const user = await User.create({
    username,
    email,
    password,
    isEmailVerified: false,
  });
  //new addition
console.log("Register API hit");
console.log("Sending email to:", user?.email);
  // generate verification token **


const verificationToken = crypto.randomBytes(32).toString("hex");

const hashedToken = crypto
  .createHash("sha256")
  .update(verificationToken)
  .digest("hex");

user.emailVerificationToken = hashedToken;

user.emailVerificationExpiry = Date.now() + 24 * 60 * 60 * 1000; // 24 hrs

await user.save({ validateBeforeSave: false });
  // const { unhashedToken, hashedToken, tokenExpiry } =
  //   generateTemporaryToken();

  // user.emailVerificationToken = hashedToken;
  // user.emailVerificationExpiry = tokenExpiry;

  // await user.save({ validateBeforeSave: false });

  // console.log("Sending email to:", user.email);

  // // verification link
  const verificationUrl =
    `${req.protocol}://${req.get("host")}/api/v1/auth/verify-email/${verificationToken}`;

  // send email
  await sendEmail({
    email: user?.email,
    subject: "Please verify your email",
    mailgenContent: emailVerificationMailgenContent(
      user.username,
      // "http://localhost:8000/test-verification"
      // // `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unhashedToken}`,
      verificationUrl
    ),
  });

  // fetch created user without sensitive fields
  const createdUser = await User.findById(user._id).select(
    "-password -refreshToken -emailVerificationToken -emailVerificationExpiry"
  );

  if (!createdUser) {
    throw new ApiError(500, "User registration failed");
  }

  return res
  .status(201)
  .json(
    new ApiResponse(
      201,
      { user: createdUser },
      "User registered successfully. Please check your email to verify your account."
    )
  );
});

const login = asyncHandler(async (req, res) => {
  // login logic here
  const { email, password ,username} = req.body;

    if ((!email) ) {
        throw new ApiError(400, "Email is required");}

    const user=await User.findOne({email}) ;
    if(!user){
        throw new ApiError(404, "User not found with the provided email");
    }
    if (!user.isEmailVerified) {
  throw new ApiError(403, "Please verify your email first");
}

const isPasswordCorrect = await user.isPasswordCorrect(password);

if (!isPasswordCorrect) {
  throw new ApiError(401, "Invalid credentials");
}
   


    const { accessToken, refreshToken } = await
    generateAccessAndRefreshTokens(user._id);

  const LoggedinUser = await User.findById(user._id).select(
    "-password -refreshToken -emailVerificationToken -emailVerificationExpiry"
  );

  const options = {
    httpOnly: true,
    secure: false, // Set to true in production with HTTPS
  };

  return res    
  .status(200)
  .cookie("accessToken", accessToken, options)
  .cookie("refreshToken", refreshToken, options)
  .json(
      new ApiResponse(
        200,
        { user: LoggedinUser, accessToken,refreshToken},
        "User logged in successfully"
      ) 
    );


  });
  
const  logoutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(
      req.user._id, 
      { $set: { refreshToken: "" },
      },
      { new: true

       }
    );
    const options = {
      httpOnly: true,
      secure: true,
    };
    return res
      .status(200)
      .clearCookie("accessToken",options)
      .clearCookie("refreshToken",options)
      .json(new ApiResponse(200, {}, "User logged out successfully"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
  return res.status(200).json(
    new ApiResponse(200, { user: req.user }, "Current user fetched successfully")
  );
});
  
const verifyEmail = asyncHandler(async (req, res) => {
  const { verificationToken } = req.params;
  if (!verificationToken) {
    throw new ApiError(400, "Verification token is required");
  }
  let hashedToken = crypto    
  .createHash("sha256")
  .update(verificationToken)
  .digest("hex");

  const user= await User.findOne(
    {
      emailVerificationToken: hashedToken,
      emailVerificationExpiry: { $gt: Date.now() }
    }
  );

  if (!user) {
    throw new ApiError(400, "Invalid or expired verification token");
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpiry = undefined;

  await user.save({ validateBeforeSave: false });

  return res
  .status(200)
  .json(
    new ApiResponse(200, {isEmailVerified: true}, "Email verified successfully")
  );
});

const resendEmailVerification = asyncHandler(async (req, res) => {
  // const { email } = req.body;
  const user = await User.findById(req.user._id);

  // if (!email) {
  //   throw new ApiError(400, "Email is required");
  // }

  // const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User not found with the provided email");
  }

  if (user.isEmailVerified) {
    throw new ApiError(400, "Email is already verified");
  }

  // Generate a new verification token
  const verificationToken = crypto.randomBytes(32).toString("hex");
  // const hashedToken = crypto
  //   .createHash("sha256")
  //   .update(verificationToken)
  //   .digest("hex");

  user.emailVerificationToken = verificationToken;
  // user.emailVerificationExpiry = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
  await user.save();
  // await user.save({ validateBeforeSave: false });

  // Send verification email
  // await sendEmail({
  //   email: user.email,
  //   subject: "Please verify your email",
  //   mailgenContent: emailVerificationMailgenContent(
  //     user.username,
  //     `${req.protocol}://${req.get("host")}/api/v1/auth/verify-email/${verificationToken}`
  //   ),
  // });
  console.log("New verification token:", verificationToken);

  return res.status(200).json(
    new ApiResponse(200, {}, "Verification email sent successfully")
  );
});

const refreshAccessToken = asyncHandler(async (req, res) => {
   // ✅ ADD HERE
  // console.log("Cookies:", req.cookies);
  const incomingRefreshToken =
    req.cookies.refreshToken || req.body.refreshToken;

  if (!incomingRefreshToken) {
    throw new ApiError(401, "Refresh token is required");
  }

  try {
    const decodedToken = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET
    );
    const user = await User.findById(decodedToken._id).select("+refreshToken");
    // const user = await User.findById(decodedToken.userId);

    // ✅ ADD THESE LOGS HERE
    // console.log("Incoming:", incomingRefreshToken);
    // console.log("DB:", user?.refreshToken);

    if (!user || user.refreshToken !== incomingRefreshToken) {
      throw new ApiError(401, "Invalid refresh token");
    }

    const { accessToken, refreshToken } =
      await generateAccessAndRefreshTokens(user._id);

    const options = {
      httpOnly: true,
      secure: false, // Set to true in production with HTTPS
    };

    // ✅ SET COOKIES
    return res
      .status(200)
      .cookie("accessToken", accessToken, options)
      .cookie("refreshToken", refreshToken, options)
      .json({
        success: true,
        message: "Access token refreshed",
        accessToken,
        refreshToken,
      });

  } catch (error) {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

});
const forgotPasswordRequest = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User not found with the provided email");
  }
  const { unhashedToken, hashedToken, tokenExpiry } =
   user.generateTemporaryToken();
   user.forgotPasswordToken = hashedToken;
    user.forgotPasswordExpiry = tokenExpiry;
    await user.save({ validateBeforeSave: false });

    await sendEmail({
      email: user?.email,
      subject: "Password Reset Request",
      mailgenContent: forgotPasswordMailgenContent(
        user.username,
        `${process.env.FORGOT_PASSWORD_REDIRECT_URL}/${unhashedToken}`
      ),
});
return res.status(200).json(  new ApiResponse(200, {}, "Password reset email sent successfully"));
});

const resetForgotPassword = asyncHandler(async (req, res) => {
  const {resetToken } = req.params;
  const { newPassword } = req.body;
 let hashedToken = crypto  
  .createHash("sha256")
   .update(resetToken)
   .digest("hex");
  const user = await User.findOne({ forgotPasswordToken: hashedToken,
      forgotPasswordExpiry: { $gt: Date.now() }
   });

  if (!user) {
    throw new ApiError(400, "Invalid or expired password reset token");
  }

  // if (Date.now() > user.forgotPasswordExpiry) {
  //   throw new ApiError(400, "Password reset token has expired");
  // }

  user.password = newPassword;
  user.forgotPasswordToken = undefined;
  user.forgotPasswordExpiry = undefined;

  await user.save({ validateBeforeSave: false });

  return res.status(200).json(
    new ApiResponse(200, {}, "Password reset successfully")
  );
});

const changeCurrentPassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id);

  const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);

  if (!isPasswordCorrect) {
    throw new ApiError(400, "Invalid old password");
  }

  user.password = newPassword;
  await user.save({ validateBeforeSave: false });

  return res.status(200).json(
    new ApiResponse(200, {}, "Password changed successfully")
  );
});

export { registerUser, login ,logoutUser,getCurrentUser,verifyEmail,resendEmailVerification,refreshAccessToken,forgotPasswordRequest,resetForgotPassword,changeCurrentPassword}