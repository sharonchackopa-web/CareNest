const express = require("express");
const router = express.Router();

const { getdocters, getDoctorById, updateDocterAvailability } = require("../controllers/docterController");
const { protect, requireRole } = require("../middleware/authmiddleware");

router.get("/",getdocters );
router.patch("/availability", protect, requireRole("doctor"), updateDocterAvailability);

router.get("/:id", getDoctorById);

module.exports = router;
