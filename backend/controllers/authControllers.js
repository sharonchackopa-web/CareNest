const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { promisify } = require("util");
const { sendOtpEmail, sendPasswordResetOtpEmail, sendPasswordChangeOtpEmail } = require("../utils/emailService");

const scryptAsync = promisify(crypto.scrypt);

const googleLogin = async (req, res) => {
  const credential = req.body?.credential;
  if (typeof credential !== "string" || !credential) {
    return res.status(400).json({ message: "Google credential is required." });
  }
  if (!process.env.GOOGLE_CLIENT_ID) {
    return res.status(503).json({ message: "Google login is not configured on the server." });
  }

  try {
    const googleResponse = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!googleResponse.ok) {
      return res.status(401).json({ message: "Google sign-in could not be verified." });
    }

    const identity = await googleResponse.json();
    if (
      identity.aud !== process.env.GOOGLE_CLIENT_ID ||
      !["accounts.google.com", "https://accounts.google.com"].includes(identity.iss) ||
      identity.email_verified !== "true" ||
      !identity.email ||
      !identity.sub
    ) {
      return res.status(401).json({ message: "Google sign-in could not be verified." });
    }

    const email = identity.email.trim().toLowerCase();
    let user = await User.findOne({ email });
    if (!user) {
      const randomPassword = await scryptAsync(crypto.randomBytes(32), crypto.randomBytes(16), 64);
      user = await User.create({
        name: (identity.name || email.split("@")[0]).trim().slice(0, 60),
        email,
        password: randomPassword.toString("hex"),
        avatar: "avatar1",
        role: "patient",
        emailVerified: true,
      });
    } else if (!user.emailVerified) {
      user.emailVerified = true;
      user.emailVerificationOtpHash = null;
      user.emailVerificationOtpExpiresAt = null;
      await user.save();
    }

    if (user.isBlocked) {
      return res.status(403).json({ message: "Your account is blocked. Please contact support." });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      message: "Signed in with Google.",
      token,
      user: { id: user._id, name: user.name, email: user.email, avatar: user.avatar, role: user.role },
    });
  } catch (error) {
    console.error("Google login failed:", error.message);
    return res.status(500).json({ message: "Google sign-in failed. Please try again." });
  }
};


  function createEmailOtp() {
    const SixDigitcode = crypto.randomInt(100000, 1000000).toString();
    const hashSixDigitcode= crypto.createHash("sha256").update(SixDigitcode).digest("hex");

    return {
  code: SixDigitcode,
  hash: hashSixDigitcode,
};
  }

const loginUser = async (req, res) => {


  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }
    if (user.emailVerified === false) {
  return res.status(403).json({
    message: "Please verify your email before logging in.",
  });
}

    const ismatch = await bcrypt.compare(password, user.password);
    if (!ismatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }
    if (user.isBlocked) {
  return res.status(403).json({
    message: "Your account is blocked. Please contact support.",
  });
}

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    res.status(200).json({
      message: "login succesfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error ",
    });
  }
};

const registerUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      confirmpassword,
      avatar = "avatar1",
      role = "patient",
    
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }
    if (password !== confirmpassword) {
      return res.status(400).json({
        message: "Passwords do not match.",
      });
    }

    const validAvatars = ["avatar1", "avatar2", "avatar3", "avatar4"];
    if (!validAvatars.includes(avatar)) {
      return res.status(400).json({
        message: "Invalid avatar selection",
      });
    }

    const validRoles = ["patient", "doctor"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        message: "Invalid role",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const { code, hash } = createEmailOtp();

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      avatar,
      role,
      emailVerified: false,
      emailVerificationOtpHash: hash,
      emailVerificationOtpExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

   try {
  await sendOtpEmail(user.email, code);
} catch (emailError) {
  await User.deleteOne({ _id: user._id, emailVerified: false });
  console.error(
    "OTP email delivery failed:",
    JSON.stringify({
      code: emailError.code,
      responseCode: emailError.responseCode,
      response: emailError.response,
      message: emailError.message,
    })
  );

  return res.status(502).json({
    message: "Verification email could not be sent. Please try registering again.",
  });
}

    return res.status(201).json({
      message: "Account created. Check your email for the verification code.",
      email: user.email,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server error",
    });
  }
};
const verifyEmailOtp = async (req, res) => {
  try {
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const code =
      typeof req.body.code === "string"
        ? req.body.code.trim()
        : "";

    if (!email || !/^\d{6}$/.test(code)) {
      return res.status(400).json({
        message: "Enter your email and the 6-digit code",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        message: "Account not found",
      });
    }

    if (user.emailVerified) {
      return res.status(400).json({
        message: "Email is already verified",
      });
    }

    if (
      !user.emailVerificationOtpHash ||
      !user.emailVerificationOtpExpiresAt ||
      user.emailVerificationOtpExpiresAt <= new Date()
    ) {
      return res.status(400).json({
        message: "Code expired. Request a new code.",
      });
    }

    const submittedHash = crypto
      .createHash("sha256")
      .update(code)
      .digest("hex");

    if (submittedHash !== user.emailVerificationOtpHash) {
      return res.status(400).json({
        message: "Incorrect verification code",
      });
    }

    user.emailVerified = true;
    user.emailVerificationOtpHash = null;
    user.emailVerificationOtpExpiresAt = null;
    await user.save();

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    return res.status(200).json({
      message: "Email verified successfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server error",
    });
  }
};

const resendOtp = async (req, res) => {
  try {
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({ email });

    // Use the same response for unknown or already verified accounts.
    if (!user || user.emailVerified) {
      return res.status(200).json({
        message: "If an unverified account exists, a new code will be sent.",
      });
    }

    const { code, hash } = createEmailOtp();

    user.emailVerificationOtpHash = hash;
    user.emailVerificationOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    try {
      await sendOtpEmail(user.email, code);
    } catch (emailError) {
      // The new code could not be delivered, so remove it from the account.
      user.emailVerificationOtpHash = null;
      user.emailVerificationOtpExpiresAt = null;
      await user.save();

      console.error("OTP resend failed:", JSON.stringify({
        code: emailError.code,
        responseCode: emailError.responseCode,
        response: emailError.response,
        message: emailError.message,
      }));

      return res.status(502).json({
        message: "Could not send the verification email. Please try again.",
      });
    }

    return res.status(200).json({
      message: "A new verification code was sent to your email.",
    });
  } catch (error) {
    console.error("Resend OTP error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

const updateProfile = async (req,res) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const {avatar} = req.body;
    const email = req.body.email;
    const validAvatars = ["avatar1" , "avatar2" ,"avatar3","avatar4" ];
    if(name.length < 2 || name.length > 60){
      return res.status(400).json({
        message:"Name must be between 2 and 60 characters",
      })
    }
    if(!validAvatars.includes(avatar)) {
      return res.status(400).json({
        message: "Invalid avatar selection",
      })
    }
    if(!email){
      return res.status(400).json({
        message:"Invalid email"
      })
    }
    const updateUser = await User.findByIdAndUpdate(
      req.user.id,
      {name,avatar,email},
      {new:true , runValidators:true},
    ).select("name email avatar role");
       if (!updateUser) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      message: "Profile updated successfully",
      user: {
        id: updateUser._id,
        name: updateUser.name,
        email: updateUser.email,
        avatar: updateUser.avatar,
        role: updateUser.role,
      },
    });
  } catch(error)  {
    
    return res.status(500).json({ message: "Server error" });
  }
}

const updateDocterProfile = async ( req,res) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const specialty =typeof req.body.specialty === "string" ? req.body.specialty.trim() : "";
    const clinicName =typeof req.body.clinicName === "string" ? req.body.clinicName.trim() : "";
    const bio =typeof req.body.bio === "string" ? req.body.bio.trim() : "";
    const experienceYears = Number(req.body.experienceYears);
       const consultationFee = Number(req.body.consultationFee);


    if (name.length < 2 || name.length > 60) {
      return res.status(400).json({
        message: "Name must be between 2 and 60 characters",
      });
    }

        if (
      !Number.isFinite(experienceYears) ||
      experienceYears < 0 ||
      !Number.isFinite(consultationFee) ||
      consultationFee < 0
    ) {
      return res.status(400).json({
        message: "Experience and consultation fee must be valid non-negative numbers",
      });
    }
        if (
      specialty.length > 100 ||
      clinicName.length > 120 ||
      bio.length > 1000
    ) {
      return res.status(400).json({
        message: "One or more profile fields are too long",
      });
    }

   const doctor = await User.findOneAndUpdate(
      { _id: req.user.id, role: "doctor" },
      {
        name,
        specialty,
        experienceYears,
        clinicName,
        consultationFee,
        bio,
      },
      { new: true, runValidators: true }
    ).select(
      "name email avatar role specialty experienceYears clinicName consultationFee bio"
    );
    if(!doctor){
      return res.status(404).json({
        message:"Doctor account not found"
      });
    }
     return res.status(200).json({
      message: "Doctor profile updated successfully",
      doctor,
    });
  } catch (error) {
     console.error("Doctor profile update failed:", error.message);
    return res.status(500).json({ message: "Server error" });

  }
}
const requestPasswordReset = async (req,res) => {
  const email = req.body?.email?.trim().toLowerCase();
  if(!email) {
    return res.status(400).json({
      message:"Enter your email address."
    })
  }

  const message = "If an account with that email exists, a reset code has been sent.";
  try {
    const user = await User.findOne({email,emailVerified:true});
    if(user) {
      const {code,hash} = createEmailOtp();
      user.passwordResetOtpHash = hash;
      user.passwordResetOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
      await user.save();
      try {
        await sendPasswordResetOtpEmail(email,code);

      } catch (emailError) {
        user.passwordResetOtpHash = null;
        user.passwordResetOtpExpiresAt = null;
        await user.save();

        console.error("Reset email failed:", {
          code: emailError.code,
          responseCode: emailError.responseCode,
          response: emailError.response,
          message: emailError.message,
        });
        return res.status(502).json({
          message: "Could not send the reset code. Check the email address and try again, or contact support.",
        });
      }
    }
      return res.status(200).json({ message });
  } catch (error) {
        console.error("Password reset request failed:", error.message);
    return res.status(500).json({ message: "Could not process the request." });
  }
}

const resetPasswordWithOtp = async (req, res) => {
  const email = req.body?.email?.trim().toLowerCase();
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  const newPassword = req.body?.newPassword;

  if (!email || !/^\d{6}$/.test(code) || typeof newPassword !== "string") {
    return res.status(400).json({ message: "Enter your email, 6-digit code, and new password." });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters long." });
  }

  try {
    const user = await User.findOne({ email, emailVerified: true });
    const invalidCodeMessage = "Invalid or expired reset code.";

    if (
      !user ||
      !user.passwordResetOtpHash ||
      !user.passwordResetOtpExpiresAt ||
      user.passwordResetOtpExpiresAt <= new Date()
    ) {
      return res.status(400).json({ message: invalidCodeMessage });
    }

    const submittedHash = crypto.createHash("sha256").update(code).digest("hex");
    if (submittedHash !== user.passwordResetOtpHash) {
      return res.status(400).json({ message: invalidCodeMessage });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.passwordResetOtpHash = null;
    user.passwordResetOtpExpiresAt = null;
    await user.save();

    return res.status(200).json({ message: "Password reset successfully. You can log in now." });
  } catch (error) {
    console.error("Password reset failed:", error.message);
    return res.status(500).json({ message: "Could not reset your password." });
  }
};

const requestPasswordChangeOtp = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("email");
    if (!user) return res.status(404).json({ message: "User account not found." });

    const { code, hash } = createEmailOtp();
    user.passwordChangeOtpHash = hash;
    user.passwordChangeOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    user.passwordChangeOtpVerifiedAt = null;
    await user.save();

    try {
      await sendPasswordChangeOtpEmail(user.email, code);
    } catch (emailError) {
      user.passwordChangeOtpHash = null;
      user.passwordChangeOtpExpiresAt = null;
      user.passwordChangeOtpVerifiedAt = null;
      await user.save();
      console.error("Password change OTP email failed:", JSON.stringify({
        code: emailError.code,
        responseCode: emailError.responseCode,
        response: emailError.response,
        message: emailError.message,
      }));
      return res.status(502).json({ message: "Could not send the verification code. Please try again." });
    }

    return res.status(200).json({
      message: "A password change code was sent to your email.",
      email: user.email,
    });
  } catch (error) {
    console.error("Password change OTP request failed:", error.message);
    return res.status(500).json({ message: "Could not request a password change code." });
  }
};

const verifyPasswordChangeOtp = async (req, res) => {
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  if (!/^\d{6}$/.test(code)) {
    return res.status(400).json({ message: "Enter the 6-digit verification code." });
  }

  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User account not found." });

    if (
      !user.passwordChangeOtpHash ||
      !user.passwordChangeOtpExpiresAt ||
      user.passwordChangeOtpExpiresAt <= new Date()
    ) {
      return res.status(400).json({ message: "Code expired. Request a new code." });
    }

    const submittedHash = crypto.createHash("sha256").update(code).digest("hex");
    if (submittedHash !== user.passwordChangeOtpHash) {
      return res.status(400).json({ message: "Incorrect verification code." });
    }

    user.passwordChangeOtpHash = null;
    user.passwordChangeOtpExpiresAt = null;
    user.passwordChangeOtpVerifiedAt = new Date();
    await user.save();

    return res.status(200).json({ message: "Code verified. You can choose a new password." });
  } catch (error) {
    console.error("Password change OTP verification failed:", error.message);
    return res.status(500).json({ message: "Could not verify the code." });
  }
};

const changePassword = async (req, res) => {
  const newPassword = req.body?.newPassword;
  if (typeof newPassword !== "string" || newPassword.length < 8) {
    return res.status(400).json({ message: "New password must be at least 8 characters long." });
  }

  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User account not found." });

    const verifiedAt = user.passwordChangeOtpVerifiedAt?.getTime();
    const verificationStillValid =
      Number.isFinite(verifiedAt) && Date.now() - verifiedAt <= 5 * 60 * 1000;

    if (!verificationStillValid) {
      return res.status(403).json({ message: "Verify the email code before changing your password." });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.passwordChangeOtpVerifiedAt = null;
    await user.save();

    return res.status(200).json({ message: "Password changed successfully." });
  } catch (error) {
    console.error("Password change failed:", error.message);
    return res.status(500).json({ message: "Could not change your password." });
  }
};

module.exports = {
  googleLogin,
  registerUser,
  loginUser,
  updateProfile,
  verifyEmailOtp,
  resendOtp,
  updateDocterProfile,
  requestPasswordReset,
  resetPasswordWithOtp,
  requestPasswordChangeOtp,
  verifyPasswordChangeOtp,
  changePassword,
};


