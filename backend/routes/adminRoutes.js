const express = require("express");
const router = express.Router();

const {getAdminUsers , updateUserBlockStatus , updateUserRole} = require("../controllers/adminControllers");

const {protect , requireRole} = require("../middleware/authmiddleware");

router.get("/users", protect, requireRole("admin"), getAdminUsers);

router.patch(
  "/users/:id/role",
  protect,
  requireRole("admin"),
  updateUserRole,
);

router.patch("/users/:id/block" , protect, requireRole("admin"),updateUserBlockStatus);
module.exports = router;
