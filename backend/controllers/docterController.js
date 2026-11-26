const User = require("../models/User");
const validDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const validDurations = [15, 30, 45, 60];

function timeToMinutes(value) {
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

const getdocters = async (req,res) => {
try {
  const docters = await User.find({role:"doctor"}).select("name email avatar specialty experienceYears clinicName bio consultationFee availability");
  return res.status(200).json({
    count:docters.length,
    docters
  })
} catch (error) {
  return res.status(500).json({
    message:"Server error"
  })
}
}
const getDoctorById = async (req, res) => {
  try {
    const doctor = await User.findOne({
      _id: req.params.id,
      role: "doctor",
    }).select("name email avatar specialty experienceYears clinicName bio consultationFee availability");

    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    return res.status(200).json({ doctor });
  } catch (error) {
    return res.status(400).json({ message: "Invalid doctor ID" });
  }
};

const updateDocterAvailability = async (req, res) => {
  try {
    const { isAcceptingAppointments, days, startTime, endTime, slotDurationMinutes } = req.body;

    if (typeof isAcceptingAppointments !== "boolean") {
      return res.status(400).json({ message: "Choose whether you are accepting appointments." });
    }
    if (!Array.isArray(days) || days.some((day) => !validDays.includes(day))) {
      return res.status(400).json({ message: "Select valid days of the week." });
    }
    if (isAcceptingAppointments && days.length === 0) {
      return res.status(400).json({ message: "Select at least one available day." });
    }

    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);
    const duration = Number(slotDurationMinutes);
    if (
      startMinutes === null ||
      endMinutes === null ||
      endMinutes <= startMinutes ||
      !validDurations.includes(duration)
    ) {
      return res.status(400).json({ message: "Check the hours and appointment length." });
    }

    const availability = {
      isAcceptingAppointments,
      days: [...new Set(days)],
      startTime,
      endTime,
      slotDurationMinutes: duration,
    };

    const doctor = await User.findOneAndUpdate(
      { _id: req.user.id, role: "doctor" },
      { $set: { availability } },
      { new: true, runValidators: true },
    ).select("availability");

    if (!doctor) {
      return res.status(404).json({ message: "Doctor account not found." });
    }

    return res.status(200).json({
      message: "Availability updated successfully.",
      availability: doctor.availability,
    });
  } catch (error) {
    console.error("Doctor availability update failed:", error.message);
    return res.status(500).json({ message: "Could not update availability." });
  }
};

module.exports = { getdocters, getDoctorById, updateDocterAvailability };
