import type { Request, Response, NextFunction } from "express";

import jwt from "jsonwebtoken";
import config from "../config/env";

type UserRole = "attendee" | "organizer";

const auth = (...requiredRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const authorization = req.headers.authorization;

    // Check if authorization header exists
    if (!authorization) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // Support both Bearer token and raw token
    const token = authorization.replace(/^Bearer\s+/i, "").trim();

    try {
      // Verify JWT token
      const decoded = jwt.verify(token, config.jwt_secret, {
        algorithms: ["HS256"],
      });

      // Validate decoded payload
      if (
        typeof decoded === "string" ||
        typeof decoded.id !== "number" ||
        !Number.isSafeInteger(decoded.id) ||
        decoded.id <= 0 ||
        (decoded.role !== "attendee" && decoded.role !== "organizer")
      ) {
        return res.status(401).json({
          success: false,
          message: "Invalid token",
        });
      }

      // Attach authenticated user
      req.user = {
        id: decoded.id,
        role: decoded.role,
      };

      // Check required roles
      if (requiredRoles.length > 0 && !requiredRoles.includes(decoded.role)) {
        return res.status(403).json({
          success: false,
          message: "Forbidden",
        });
      }
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
    }

    next();
  };
};

export default auth;
