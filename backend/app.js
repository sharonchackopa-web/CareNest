const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoute");
const doctorRoutes = require("./routes/doctorRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();
const frontendOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

app.use(express.json());
app.use(cors({ origin: frontendOrigin }));
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);

app.get("/", (req, res) => res.send("server running"));
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Server is healthy" });
});

app.use("/api/docters", doctorRoutes);
app.use("/api/appointments", appointmentRoutes);

module.exports = app;
