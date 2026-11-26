require("dotenv").config();
const mongoose = require("mongoose");
const { verifyEmailTransport } = require("./utils/emailService");
const app = require("./app");
const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("Mongodb connected");
    verifyEmailTransport()
      .then(() => console.log("Email transport connected"))
      .catch((error) => {
        console.error("Email transport verification failed:", {
          code: error.code,
          responseCode: error.responseCode,
          response: error.response,
          message: error.message,
        });
        if (error.responseCode === 535) {
          console.error(
            "Gmail rejected SMTP authentication. Set SMTP_USER to the Gmail address and SMTP_PASS to a valid Google App Password in backend/.env, then restart the backend."
          );
        }
      });
    app.listen(PORT, () => {
      console.log(`Server running on port: ${PORT}`);
    });
  })
  .catch((error) => {
    console.log("MongoDB connection failed:", error.message);
  });
