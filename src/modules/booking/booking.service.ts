import { pool } from "../../config/db";
import type { ICreateBooking } from "./booking.interface";

const createBookingIntoDB = async (
  payload: ICreateBooking,
  attendeeId: number,
) => {
  const { event_id, tickets_booked } = payload;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Step 1: Find the event and lock the row
    const eventResult = await client.query(
      `
            SELECT * FROM events
            WHERE id = $1
            FOR UPDATE
        `,
      [event_id],
    );

    if (eventResult.rows.length === 0) {
      throw new Error("Event not found");
    }

    const event = eventResult.rows[0];

    // Step 2: Prevent organizers from booking own events
    if (event.organizer_id === attendeeId) {
      throw new Error("Organizers cannot book their own events");
    }

    // Step 3: Check if the event has already passed
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new Error("Event has already passed");
    }

    // Step 4: Check available seats
    if (event.available_seats < tickets_booked) {
      throw new Error("Insufficient available seats");
    }

    // Step 5: Decrement available seats
    await client.query(
      `
            UPDATE events
            SET
                available_seats = available_seats - $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
        `,
      [tickets_booked, event_id],
    );

    // Step 6: Calculate total price and create booking
    const bookingResult = await client.query(
      `
            INSERT INTO bookings (
                event_id,
                attendee_id,
                tickets_booked,
                total_price,
                status
            )
            SELECT
                id,
                $1,
                $2,
                price * $2::INTEGER,
                'confirmed'
            FROM events
            WHERE id = $3
            RETURNING *
        `,
      [attendeeId, tickets_booked, event_id],
    );

    // Step 7: Save all changes
    await client.query("COMMIT");

    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const getUserBookingsFromDB = async (userId: number) => {
  const result = await pool.query(
    `
        SELECT
            bookings.id,
            json_build_object(
                'id', events.id,
                'title', events.title,
                'date', events.date,
                'location', events.location
            ) AS event,
            bookings.tickets_booked,
            bookings.total_price,
            bookings.status,
            bookings.created_at
        FROM bookings
        INNER JOIN events
            ON bookings.event_id = events.id
        WHERE bookings.attendee_id = $1
        ORDER BY bookings.created_at DESC
    `,
    [userId],
  );

  return result.rows;
};

const cancelBookingIntoDB = async (bookingId: number, userId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Step 1: Find the booking
    const bookingResult = await client.query(
      `
            SELECT * FROM bookings
            WHERE id = $1
        `,
      [bookingId],
    );

    if (bookingResult.rows.length === 0) {
      throw new Error("Booking not found");
    }

    const initialBooking = bookingResult.rows[0];

    // Step 2: Check booking ownership
    if (initialBooking.attendee_id !== userId) {
      throw new Error("Forbidden");
    }

    // Step 3: Find and lock the event
    const eventResult = await client.query(
      `
            SELECT * FROM events
            WHERE id = $1
            FOR UPDATE
        `,
      [initialBooking.event_id],
    );

    if (eventResult.rows.length === 0) {
      throw new Error("Booking not found");
    }

    const event = eventResult.rows[0];

    // Step 4: Lock and retrieve the latest booking
    const lockedBookingResult = await client.query(
      `
            SELECT * FROM bookings
            WHERE id = $1
            FOR UPDATE
        `,
      [bookingId],
    );

    if (lockedBookingResult.rows.length === 0) {
      throw new Error("Booking not found");
    }

    const booking = lockedBookingResult.rows[0];

    // Step 5: Check if already cancelled
    if (booking.status === "cancelled") {
      throw new Error("Booking already cancelled");
    }

    // Step 6: Check if the event has already started
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new Error("Event has already passed");
    }

    // Step 7: Update booking status
    const updatedBookingResult = await client.query(
      `
            UPDATE bookings
            SET
                status = 'cancelled',
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
            RETURNING *
        `,
      [bookingId],
    );

    // Step 8: Restore available seats
    await client.query(
      `
            UPDATE events
            SET
                available_seats = available_seats + $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
        `,
      [booking.tickets_booked, booking.event_id],
    );

    // Step 9: Save all changes
    await client.query("COMMIT");

    return updatedBookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = {
  createBookingIntoDB,
  getUserBookingsFromDB,
  cancelBookingIntoDB,
};
