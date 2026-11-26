const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const User = require("../models/User");

const validVisitTypes = ["In person", "Video visit"];
const validDoctorStatuses = ["Confirmed", "Completed"];

function timeToMinutes(value) {
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getAppointmentDate(dateString) {
  if (typeof dateString !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return null;
  const date = new Date(`${dateString}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dateString ? null : date;
}

async function populateAppointment(appointment) {
  return appointment.populate([
    { path: "doctorId", select: "name avatar specialty" },
    { path: "patientId", select: "name" },
  ]);
}

function presentAppointment(appointment) {
  const record = appointment.toObject();
  return {
    ...record,
    doctorName: record.doctorId?.name || "Doctor",
    doctorAvatar: record.doctorId?.avatar || "avatar1",
    doctorSpecialty: record.doctorId?.specialty || "Healthcare professional",
    patientName: record.patientId?.name || record.patientName,
  };
}

const createAppointment = async (req, res) => {
  try {
    const { doctorId, date, time, visitType, reason = "" } = req.body;

    if (!mongoose.isValidObjectId(doctorId)) {
      return res.status(400).json({ message: "Choose a valid doctor." });
    }
    if (!getAppointmentDate(date) || date < getLocalDateKey()) {
      return res.status(400).json({ message: "Choose a valid future appointment date." });
    }
    if (timeToMinutes(time) === null || !validVisitTypes.includes(visitType)) {
      return res.status(400).json({ message: "Choose a valid appointment time and visit type." });
    }
    if (typeof reason !== "string" || reason.trim().length > 300) {
      return res.status(400).json({ message: "The visit note must be 300 characters or fewer." });
    }

    const [patient, doctor] = await Promise.all([
      User.findOne({ _id: req.user.id, role: "patient", isBlocked: false }).select("name"),
      User.findOne({ _id: doctorId, role: "doctor", isBlocked: false }).select("availability"),
    ]);
    if (!patient) return res.status(403).json({ message: "A patient account is required to book." });
    if (!doctor) return res.status(404).json({ message: "Doctor not found or unavailable." });

    const availability = doctor.availability;
    if (!availability?.isAcceptingAppointments) {
      return res.status(409).json({ message: "This doctor is not accepting appointments right now." });
    }

    const appointmentDate = getAppointmentDate(date);
    const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const weekday = weekdays[appointmentDate.getUTCDay()];
    const start = timeToMinutes(availability.startTime);
    const end = timeToMinutes(availability.endTime);
    const requested = timeToMinutes(time);
    const duration = Number(availability.slotDurationMinutes);

    if (
      !availability.days?.includes(weekday) ||
      start === null ||
      end === null ||
      !Number.isFinite(duration) ||
      requested < start ||
      requested + duration > end ||
      (requested - start) % duration !== 0
    ) {
      return res.status(409).json({ message: "That time is outside the doctor's current availability." });
    }
    if (date === getLocalDateKey() && requested <= new Date().getHours() * 60 + new Date().getMinutes()) {
      return res.status(409).json({ message: "Choose a time that has not already passed." });
    }

    const existingAppointment = await Appointment.findOne({
      doctorId,
      date,
      time,
      status: { $ne: "Cancelled" },
    }).select("_id");
    if (existingAppointment) {
      return res.status(409).json({ message: "That appointment time was just booked. Please choose another time." });
    }

    let appointment = await Appointment.create({
      patientId: patient._id,
      doctorId,
      patientName: patient.name,
      date,
      time,
      visitType,
      reason: reason.trim(),
      status: "Upcoming",
    });
    appointment = await populateAppointment(appointment);
    return res.status(201).json({
      message: "Your appointment is booked.",
      appointment: presentAppointment(appointment),
    });
  } catch (error) {
    if (
  error.code === 11000 &&
  error.keyPattern?.doctorId &&
  error.keyPattern?.date &&
  error.keyPattern?.time
) {
  return res.status(409).json({
    message: "That appointment time was just booked. Please choose another time.",
  });
}
    console.error("Appointment creation failed:", error.message);
    return res.status(500).json({ message: "Could not save the appointment." });
  }
};

const getMyAppointments = async (req, res) => {
  try {
    let query;
    if (req.user.role === "patient") query = { patientId: req.user.id };
    else if (req.user.role === "doctor") query = { doctorId: req.user.id };
    else return res.status(403).json({ message: "Appointments are available to patients and doctors." });

    const appointments = await Appointment.find(query)
      .sort({ date: 1, time: 1, createdAt: -1 })
      .populate([
        { path: "doctorId", select: "name avatar specialty" },
        { path: "patientId", select: "name" },
      ]);

    return res.status(200).json({
      count: appointments.length,
      appointments: appointments.map(presentAppointment),
    });
  } catch (error) {
    console.error("Appointment list failed:", error.message);
    return res.status(500).json({ message: "Could not load appointments." });
  }
};

const updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Choose a valid appointment." });
    }
    if (!validDoctorStatuses.includes(status)) {
      return res.status(400).json({ message: "Choose a valid appointment status." });
    }

    let appointment = await Appointment.findOneAndUpdate(
      { _id: req.params.id, doctorId: req.user.id },
      { $set: { status } },
      { new: true, runValidators: true },
    );
    if (!appointment) return res.status(404).json({ message: "Appointment not found." });

    appointment = await populateAppointment(appointment);
    return res.status(200).json({
      message: "Appointment status updated.",
      appointment: presentAppointment(appointment),
    });
  } catch (error) {
    console.error("Appointment status update failed:", error.message);
    return res.status(500).json({ message: "Could not update the appointment." });
  }
};

async function Handledelete(req, res) {
  try {
    const {id} = req.params;

    if(!mongoose.isValidObjectId(id)){
      return res.status(400).json({message:"Invalid appointment ID."});
    }
    const appointment = await Appointment.findOneAndUpdate({
      _id:id,
      patientId:req.user.id,
      status: { $in: ["Upcoming", "Confirmed"] },
    }, { $set: { status: "Cancelled" } }, { new: true });
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found." });
    }
    return res.status(200).json({
      message: "Appointment cancelled.",
      appointment: { _id: appointment._id, status: appointment.status },
    });

  } catch (error) {
      console.error("Appointment cancellation failed:", error.message);
    return res.status(500).json({ message: "Could not cancel the appointment." });
  }
}


module.exports = { createAppointment, getMyAppointments, updateAppointmentStatus , Handledelete };
