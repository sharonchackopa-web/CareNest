const express = require("express");
const router = express.Router();

const {registerUser, loginUser, googleLogin, updateProfile, verifyEmailOtp, resendOtp, updateDocterProfile, requestPasswordReset, resetPasswordWithOtp, requestPasswordChangeOtp, verifyPasswordChangeOtp, changePassword} = require("../controllers/authControllers.js");

const {protect , requireRole} = require("../middleware/authmiddleware.js")

const { loginLimiter, registerLimiter,otpLimiter, resendOtpLimiter,} = require("../middleware/rateLimiters");






router.post("/register" ,  registerLimiter,registerUser);

router.post("/login" ,    loginLimiter, loginUser );
router.post("/google", loginLimiter, googleLogin);

router.patch("/profile" , protect , updateProfile);

router.post("/verify-otp", otpLimiter, verifyEmailOtp);

router.post("/resend-otp",  resendOtpLimiter, resendOtp);

router.patch("/doctor-profile",protect,requireRole("doctor"),updateDocterProfile);

router.post("/forgot-password", resendOtpLimiter, requestPasswordReset);

router.post("/reset-password", otpLimiter, resetPasswordWithOtp);

router.post("/change-password/request-otp", protect, resendOtpLimiter, requestPasswordChangeOtp);
router.post("/change-password/verify-otp", protect, otpLimiter, verifyPasswordChangeOtp);
router.post("/change-password", protect, otpLimiter, changePassword);

module.exports = router;
