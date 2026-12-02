import type { Request, Response } from "express";
import { bookingService } from "./booking.service";

const createBooking = async (req: Request, res: Response) => {
  try {
    const user = req.user;

    // Check authentication
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const { event_id, tickets_booked } = req.body || {};

    // Validate event ID
    if (
      typeof event_id !== "number" ||
      !Number.isInteger(event_id) ||
      event_id <= 0 ||
      event_id > 2147483647
    ) {
      return res.status(400).json({
        success: false,
        message: "Event ID must be a positive integer",
      });
    }

    // Validate tickets booked
    if (
      typeof tickets_booked !== "number" ||
      !Number.isInteger(tickets_booked) ||
      tickets_booked <= 0 ||
      tickets_booked > 2147483647
    ) {
      return res.status(400).json({
        success: false,
        message: "Tickets booked must be a positive integer",
      });
    }

    // Create booking
    const result = await bookingService.createBookingIntoDB(
      {
        event_id,
        tickets_booked,
      },
      user.id,
    );

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      // Event not found
      if (error.message === "Event not found") {
        return res.status(404).json({
          success: false,
          message: error.message,
        });
      }

      // Organizer booking own event
      if (error.message === "Organizers cannot book their own events") {
        return res.status(403).json({
          success: false,
          message: error.message,
        });
      }

      // Business rule validation
      if (
        error.message === "Event has already passed" ||
        error.message === "Insufficient available seats"
      ) {
        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }
    }

    // PostgreSQL numeric overflow
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "22003"
    ) {
      return res.status(400).json({
        success: false,
        message: "Total booking price exceeds allowed limit",
      });
    }

    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to book tickets",
    });
  }
};

const getUserBookings = async (req: Request, res: Response) => {
  try {
    const user = req.user;

    // Check authentication
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // Get bookings of the authenticated user
    const result = await bookingService.getUserBookingsFromDB(user.id);

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve bookings",
    });
  }
};

export const bookingController = {
  createBooking,
  getUserBookings,
  
};
