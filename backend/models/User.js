const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["patient", "doctor", "admin"],
      default: "patient",
    },
    isBlocked: {
  type: Boolean,
  default: false,
},
    avatar:{
      type:String,
      enum:["avatar1","avatar2","avatar3","avatar4"],
      default:"avatar1"
    },
    specialty: {
  type: String,
  default: "",
},
experienceYears: {
  type: Number,
  default: 0,
},
clinicName: {
  type: String,
  default: "",
},
bio: {
  type: String,
  default: "",
},
consultationFee: {
  type: Number,
  default: 0,
},
availability: {
  isAcceptingAppointments: { type: Boolean, default: true },
  days: {
    type: [{ type: String, enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] }],
    default: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
  },
  startTime: { type: String, default: "09:00" },
  endTime: { type: String, default: "16:00" },
  slotDurationMinutes: { type: Number, enum: [15, 30, 45, 60], default: 30 },
},
    emailVerified: {
      type:Boolean,
      default:false,

    },
    emailVerificationOtpHash:{
      type:String,
      default:null,
    },
    emailVerificationOtpExpiresAt:{
      type:Date,
      default:null,
    },
    passwordResetOtpHash: {
  type: String,
  default: null,
},
passwordResetOtpExpiresAt: {
  type: Date,
  default: null,
},
passwordChangeOtpHash: { type: String, default: null },
passwordChangeOtpExpiresAt: { type: Date, default: null },
passwordChangeOtpVerifiedAt: { type: Date, default: null },

  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);

module.exports = User;
