import type { Request, Response } from "express";
import { bookingService } from "./booking.service";

const createBooking = async (req: Request, res: Response) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const { event_id, tickets_booked } = req.body || {};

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

      if (error.message === "Event not found") {
        return res.status(404).json({
          success: false,
          message: error.message,
        });
      }


      if (error.message === "Organizers cannot book their own events") {
        return res.status(403).json({
          success: false,
          message: error.message,
        });
      }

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

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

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

const cancelBooking = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const bookingId = Number(id);

    if (
      typeof id !== "string" ||
      !/^\d+$/.test(id) ||
      !Number.isInteger(bookingId) ||
      bookingId <= 0 ||
      bookingId > 2147483647
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking id",
      });
    }

    const result = await bookingService.cancelBookingIntoDB(bookingId, user.id);

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "Booking not found") {
        return res.status(404).json({
          success: false,
          message: error.message,
        });
      }

      if (error.message === "Forbidden") {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to cancel this booking",
        });
      }

      if (error.message === "Booking already cancelled") {
        return res.status(409).json({
          success: false,
          message: error.message,
        });
      }

      if (error.message === "Event has already passed") {
        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }
    }

    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to cancel booking",
    });
  }
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
