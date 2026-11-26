const express = require("express");
const {
  createAppointment,
  getMyAppointments,
  updateAppointmentStatus, Handledelete
} = require("../controllers/appointmentController");
const { protect, requireRole } = require("../middleware/authmiddleware");

const router = express.Router();

router.use(protect);
router.get("/mine", requireRole("patient", "doctor"), getMyAppointments);
router.post("/", requireRole("patient"), createAppointment);
router.patch("/:id/status", requireRole("doctor"), updateAppointmentStatus);

router.delete("/:id" , requireRole("patient") , Handledelete)

module.exports = router;
