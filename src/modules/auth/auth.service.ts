import { pool } from "../../config/db";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type { ILoginUser, IRegisterUser } from "./auth.interface";

const registerUserIntoDB = async (payload: IRegisterUser) => {
    const {
        name,
        email,
        password,
        role = "attendee"
    } = payload;

    // Check if email already exists
    const existingUser = await pool.query(`
        SELECT id FROM users WHERE email = $1
    `, [email]);

    if (existingUser.rows.length > 0) {
        throw new Error("Email already exists");
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user into database
    const result = await pool.query(`
        INSERT INTO users (
            name, email, password, role
        )
        VALUES ($1, $2, $3, $4)
        RETURNING id, name, email, role, created_at, updated_at
    `, [
        name,
        email,
        hashedPassword,
        role
    ]);

    return result.rows[0];
};

const loginUserIntoDB = async (payload: ILoginUser) => {
    const { email, password } = payload;

    const result = await pool.query(`
        SELECT * FROM users WHERE email = $1
    `, [email]);

    if (result.rows.length === 0) {
        throw new Error("Invalid email or password");
    }

    const user = result.rows[0];

    const matchPassword = await bcrypt.compare(
        password,
        user.password
    );

    if (!matchPassword) {
        throw new Error("Invalid email or password");
    }

    const jwtPayload = {
        id: user.id,
        role: user.role
    };

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
        throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
        jwtPayload,
        jwtSecret,
        { expiresIn: "7d" }
    );

    return {
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    };
};


export const authService = {
    registerUserIntoDB,
    loginUserIntoDB
};