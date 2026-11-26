const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  const token = authHeader.split(" ")[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: "Not authorized, invalid token" });
  }

  try {
    const user = await User.findById(decoded.id).select("role isBlocked");

    if (!user) {
      return res.status(401).json({ message: "User account not found" });
    }

    if (user.isBlocked) {
      return res.status(403).json({ message: "Your account is blocked" });
    }

    req.user = {
      id: user._id.toString(),
      role: user.role,
    };

    next();
  } catch (error) {
    return res.status(500).json({ message: "Could not verify account status" });
  }
};

  const requireRole = (...allowedRole) => (req,res,next) => {
      if(!req.user || !allowedRole.includes(req.user.role)){
        return res.status(403).json({message:"Access denied"})
      }
      next();
   }


module.exports = { protect , requireRole};
