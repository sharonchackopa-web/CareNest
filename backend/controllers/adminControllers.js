const User = require("../models/User");
const mongoose = require("mongoose");
const getAdminUsers = async (req,res) => {
    try {
    const [doctors, patients, admins] = await Promise.all([
  User.find({ role: "doctor" }).select("_id name email avatar specialty experienceYears clinicName bio isBlocked"),
  User.find({ role: "patient" }).select("_id name email avatar createdAt isBlocked"),
  User.find({ role: "admin" }).select("_id name email avatar createdAt isBlocked"),
]);

       return res.status(200).json({
        counts:{
            doctors:doctors.length,
            patients:patients.length,
            admins:admins.length,
        },
        doctors,
        patients,
        admins
       })
    } catch (err) {
        return res.status(500).json({
            message:"could not load users"
        })
    }
}
const updateUserRole = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const { role } = req.body;
    const validRoles = ["patient", "doctor", "admin"];

    if (!validRoles.includes(role)) {
      return res.status(400).json({
        message: "Role must be patient, doctor, or admin",
      });
    }

    // An admin cannot remove their own admin access.
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        message: "You cannot change your own role",
      });
    }

    const targetUser = await User.findById(req.params.id).select("_id role");

    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Keep at least one admin account.
    if (targetUser.role === "admin" && role !== "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });

      if (adminCount <= 1) {
        return res.status(400).json({
          message: "The last admin cannot be demoted",
        });
      }
    }

    targetUser.role = role;
    await targetUser.save();

    const user = await User.findById(targetUser._id).select(
      "_id name email avatar role isBlocked specialty",
    );

    return res.status(200).json({
      message: `User role updated to ${role}`,
      user,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Could not update user role",
    });
  }
};
const updateUserBlockStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const { isBlocked } = req.body;

    if (typeof isBlocked !== "boolean") {
      return res.status(400).json({
        message: "isBlocked must be true or false",
      });
    }

    const user = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: { $in: ["doctor", "patient"] },
      },
      { $set: { isBlocked } },
      { new: true, runValidators: true }
    ).select("_id name role isBlocked");

    if (!user) {
      return res.status(404).json({
        message: "Doctor or patient not found",
      });
    }

    return res.status(200).json({
      message: isBlocked ? "User blocked" : "User unblocked",
      user,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Could not update user status",
    });
  }
};

module.exports = {getAdminUsers , updateUserBlockStatus , updateUserRole};

