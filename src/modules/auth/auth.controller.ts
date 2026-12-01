import type { Request, Response } from "express";
import { authService } from "./auth.service";

const registerUser = async (req: Request, res: Response) => {
    try {
        const {
            name,
            email,
            password,
            role = "attendee"
        } = req.body ?? {};

        // Validate required fields
        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !password.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required"
            });
        }

        // Validate password
        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters"
            });
        }

        // Validate role
        if (!["attendee", "organizer"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user role"
            });
        }

        // Create user
        const result = await authService.registerUserIntoDB({
            name,
            email,
            password,
            role
        });

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: result
        });

    } catch (error) {

        // Handle duplicate email
        if (
            (error instanceof Error &&
                error.message === "Email already exists") ||
            (
                typeof error === "object" &&
                error !== null &&
                "code" in error &&
                error.code === "23505"
            )
        ) {
            return res.status(409).json({
                success: false,
                message: "Email already exists"
            });
        }

        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to register user"
        });
    }
};

const loginUser = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body ?? {};

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Invalid email address"
            });
        }

        const result = await authService.loginUserIntoDB({
            email,
            password
        });

        res.status(200).json({
            success: true,
            message: "Login successful",
            data: result
        });

    } catch (error) {

        if (
            error instanceof Error &&
            error.message === "Invalid email or password"
        ) {
            return res.status(401).json({
                success: false,
                message: error.message
            });
        }

        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to login user"
        });
    }
};


export const authController = {
    registerUser,
    loginUser
};