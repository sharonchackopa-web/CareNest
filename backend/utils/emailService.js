const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function verifyEmailTransport() {
  return transporter.verify();
}

async function sendOtpEmail(to, code) {
  return transporter.sendMail({
    from: process.env.SMTP_FROM,
    to,
    subject: "Your CareNest verification code",
    text: `Your CareNest verification code is ${code}. It expires in 10 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6">
        <h2>Verify your CareNest email</h2>
        <p>Your verification code is:</p>
        <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px">
          ${code}
        </p>
        <p>This code expires in 10 minutes.</p>
      </div>
    `,
  });
}

async function sendPasswordResetOtpEmail(to, code) {
  return transporter.sendMail({
    from: process.env.SMTP_FROM,
    to,
    subject: "Your CareNest password reset code",
    text: `Your CareNest password reset code is ${code}. It expires in 10 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6">
        <h2>Reset your CareNest password</h2>
        <p>Enter this code to reset your password:</p>
        <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px">
          ${code}
        </p>
        <p>This code expires in 10 minutes. If you didn’t request it, ignore this email.</p>
      </div>
    `,
  });
}

async function sendPasswordChangeOtpEmail(to, code) {
  return transporter.sendMail({
    from: process.env.SMTP_FROM,
    to,
    subject: "Your CareNest password change code",
    text: "Your CareNest password change code is " + code + ". It expires in 10 minutes.",
    html:
      '<div style="font-family: Arial, sans-serif; line-height: 1.6">' +
      '<h2>Verify your password change</h2>' +
      '<p>Enter this code to continue changing your CareNest password:</p>' +
      '<p style="font-size: 28px; font-weight: bold; letter-spacing: 6px">' + code + '</p>' +
      '<p>This code expires in 10 minutes. If you did not request this, secure your account.</p>' +
      '</div>',
  });
}

module.exports = {
  sendOtpEmail,
  sendPasswordResetOtpEmail,
  sendPasswordChangeOtpEmail,
  verifyEmailTransport,
};
