import { Pool } from "pg";
import config from "./env";

export const pool = new Pool({
    connectionString: config.connection_string,
})


export const initDb = async () => {
    try {
        await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role VARCHAR(20) NOT NULL DEFAULT 'attendee'
                    CHECK (role IN ('attendee', 'organizer')),
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // await pool.query(`
        // CREATE TABLE IF NOT EXISTS profile (
        //         id SERIAL PRIMARY KEY,
        //         user_id INT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        //         bio TEXT,
        //         address TEXT,
        //         phone VARCHAR(15),
        //         gender VARCHAR(15),
        //         created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        //         updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        //     )
        // `);
        console.log('Database connected successfully');
    } catch (err) {
        console.error('Error connecting to the database:', err);
    }
}