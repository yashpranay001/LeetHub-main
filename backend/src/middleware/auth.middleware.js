import jwt from "jsonwebtoken";
import { getCollection } from "../libs/db.js";

export const authMiddleware = async (req, res, next) => {
  try {
    const token = req.cookies.jwt;

    if (!token) {
      return res.status(401).json({
        message: "Unauthorized - No token provided",
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({
        message: "Unauthorized - Invalid token",
      });
    }

    const user = await getCollection("users").findOne(
      { id: decoded.id },
      { projection: { _id: 0, id: 1, image: 1, name: 1, email: 1, role: 1 } }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    req.user = user;
    return next();
  } catch (error) {
    console.error("Error authenticating user:", error);
    return res.status(500).json({ message: "Error authenticating user" });
  }
};

export const checkAdmin = (req, res, next) => {
  if (req.user?.role !== "ADMIN") {
    return res.status(403).json({
      message: "Access denied - Admins only",
    });
  }

  return next();
};
