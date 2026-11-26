const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    patientName: { type: String, required: true, trim: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    time: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    visitType: {
      type: String,
      enum: ["In person", "Video visit"],
      required: true,
    },
    reason: { type: String, trim: true, maxlength: 300, default: "" },
    status: {
      type: String,
      enum: ["Upcoming", "Confirmed", "Completed", "Cancelled"],
      default: "Upcoming",
    },
  },
  { timestamps: true },
);

appointmentSchema.index(
  { doctorId: 1, date: 1, time: 1 },
  {
    name: "uniq_active_doctor_slot",
    unique: true,
    partialFilterExpression: {
      status: { $in: ["Upcoming", "Confirmed", "Completed"] },
    },
  },
);

module.exports = mongoose.model("Appointment", appointmentSchema);
