import { pool } from "../../config/db";
import type { ICreateEvent, IUpdateEvent } from "./event.interface";

const createEventIntoDB = async (
  payload: ICreateEvent,
  organizerId: number,
) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  const result = await pool.query(
    `
        INSERT INTO events (
            title,
            description,
            category,
            date,
            location,
            total_seats,
            available_seats,
            price,
            organizer_id
        )
        VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
        RETURNING *
    `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizerId,
    ],
  );

  return result.rows[0];
};

const getAllEventsFromDB = async (search?: string) => {
  if (search) {
    const result = await pool.query(
      `
            SELECT * FROM events
            WHERE title ILIKE $1
            OR description ILIKE $1
            ORDER BY created_at DESC
        `,
      [`%${search}%`],
    );

    return result.rows;
  }

  const result = await pool.query(`
        SELECT * FROM events
        ORDER BY created_at DESC
    `);

  return result.rows;
};

const getSingleEventFromDB = async (id: number) => {
  const result = await pool.query(
    `
        SELECT 
            events.*,
            json_build_object(
                'id', users.id,
                'name', users.name,
                'email', users.email
            ) AS organizer
        FROM events
        INNER JOIN users 
            ON events.organizer_id = users.id
        WHERE events.id = $1
    `,
    [id],
  );

  return result.rows[0];
};

const updateEventIntoDB = async (
  eventId: number,
  organizerId: number,
  payload: IUpdateEvent,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Step 1: Check if event exists and lock the row
    const eventResult = await client.query(
      `
            SELECT * FROM events
            WHERE id = $1
            FOR UPDATE
        `,
      [eventId],
    );

    if (eventResult.rows.length === 0) {
      throw new Error("Event not found");
    }

    const event = eventResult.rows[0];

    // Step 2: Check event ownership
    if (event.organizer_id !== organizerId) {
      throw new Error("Forbidden");
    }

    // Step 3: Prepare dynamic update fields
    const updateFields: string[] = [];
    const values: (string | number)[] = [];

    const allowedFields = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price",
    ] as const;

    // Step 4: Add only provided fields
    for (const field of allowedFields) {
      const value = payload[field];

      if (value !== undefined) {
        values.push(value);

        updateFields.push(`${field} = $${values.length}`);
      }
    }

    if (updateFields.length === 0) {
      throw new Error("No fields provided for update");
    }

    // Step 5: Recalculate available seats
    if (payload.total_seats !== undefined) {
      const bookingResult = await client.query(
        `
                SELECT COALESCE(SUM(tickets_booked), 0) AS sold
                FROM bookings
                WHERE event_id = $1
                AND status = 'confirmed'
            `,
        [eventId],
      );

      const sold = Number(bookingResult.rows[0].sold);

      const availableSeats = payload.total_seats - sold;

      if (availableSeats < 0) {
        throw new Error("Total seats cannot be less than tickets already sold");
      }

      values.push(availableSeats);

      updateFields.push(`available_seats = $${values.length}`);
    }

    // Step 6: Refresh updated_at
    updateFields.push("updated_at = CURRENT_TIMESTAMP");

    // Step 7: Add event ID
    values.push(eventId);

    // Step 8: Execute dynamic UPDATE query
    const result = await client.query(
      `
            UPDATE events
            SET ${updateFields.join(", ")}
            WHERE id = $${values.length}
            RETURNING *
        `,
      values,
    );

    await client.query("COMMIT");

    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const deleteEventFromDB = async (
  eventId: number,
  organizerId: number,
  role: string,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Step 1: Check if event exists and lock the row
    const eventResult = await client.query(
      `
            SELECT * FROM events
            WHERE id = $1
            FOR UPDATE
        `,
      [eventId],
    );

    if (eventResult.rows.length === 0) {
      throw new Error("Event not found");
    }

    const event = eventResult.rows[0];

    // Step 2: Check role and ownership
    if (role !== "organizer" || event.organizer_id !== organizerId) {
      throw new Error("Forbidden");
    }

    // Step 3: Check for confirmed bookings
    const bookingResult = await client.query(
      `
            SELECT id FROM bookings
            WHERE event_id = $1
            AND status = 'confirmed'
            LIMIT 1
        `,
      [eventId],
    );

    if (bookingResult.rows.length > 0) {
      throw new Error("Cannot delete event with confirmed bookings");
    }

    // Step 4: Delete event
    await client.query(
      `
            DELETE FROM events
            WHERE id = $1
        `,
      [eventId],
    );

    await client.query("COMMIT");

    return null;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventFromDB
};
