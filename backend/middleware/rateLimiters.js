const { rateLimit } = require("express-rate-limit");

function makeLimiter(limit, windowMs, message) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({ message });
    },
  });
}

const loginLimiter = makeLimiter(
  10,
  15 * 60 * 1000,
  "Too many login attempts. Try again in 15 minutes."
);

const registerLimiter = makeLimiter(
  5,
  60 * 60 * 1000,
  "Too many registration attempts. Try again in an hour."
);

const otpLimiter = makeLimiter(
  10,
  15 * 60 * 1000,
  "Too many code attempts. Try again in 15 minutes."
);

const resendOtpLimiter = makeLimiter(
  3,
  15 * 60 * 1000,
  "Too many code requests. Try again in 15 minutes."
);

module.exports = {
  loginLimiter,
  registerLimiter,
  otpLimiter,
  resendOtpLimiter,
};