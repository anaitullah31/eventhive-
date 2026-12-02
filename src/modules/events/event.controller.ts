import type { Request, Response } from "express";
import { eventService } from "./event.service";

const createEvent = async (req: Request, res: Response) => {
  try {
    const organizerId = req.user?.id;

    if (!organizerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const { title, description, category, date, location, total_seats, price } =
      req.body ?? {};

    if (
      typeof title !== "string" ||
      typeof description !== "string" ||
      typeof category !== "string" ||
      typeof location !== "string" ||
      !title.trim() ||
      !description.trim() ||
      !category.trim() ||
      !location.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, description, category and location are required",
      });
    }

    if (typeof date !== "string" || Number.isNaN(Date.parse(date))) {
      return res.status(400).json({
        success: false,
        message: "Invalid event date",
      });
    }

    if (
      !Number.isInteger(total_seats) ||
      total_seats <= 0 ||
      total_seats > 2147483647
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Total seats must be a positive integer within the allowed range",
      });
    }

    if (
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price < 0 ||
      price > 99999999.99
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Price must be a valid non-negative number within the allowed range",
      });
    }

    if (title.length > 255 || category.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Title or category exceeds the maximum length",
      });
    }

    const result = await eventService.createEventIntoDB(
      {
        title,
        description,
        category,
        date,
        location,
        total_seats,
        price,
      },
      organizerId,
    );

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to create event",
    });
  }
};

const getAllEvents = async (req: Request, res: Response) => {
  try {
    const { search } = req.query;

    // Validate search query
    if (search !== undefined && typeof search !== "string") {
      return res.status(400).json({
        success: false,
        message: "Search must be a string",
      });
    }

    const result = await eventService.getAllEventsFromDB(search?.trim());

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve events",
    });
  }
};

const getSingleEvent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const eventId = Number(id);

    // Validate event ID
    if (
      typeof id !== "string" ||
      !/^\d+$/.test(id) ||
      !Number.isInteger(eventId) ||
      eventId <= 0 ||
      eventId > 2147483647
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid event id",
      });
    }

    // Get event from database
    const result = await eventService.getSingleEventFromDB(eventId);

    // Check if event exists
    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: result,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve event",
    });
  }
};

const updateEvent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const organizerId = req.user?.id;

    // Check authentication
    if (!organizerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // Validate event ID
    const eventId = Number(id);

    if (
      typeof id !== "string" ||
      !/^\d+$/.test(id) ||
      !Number.isInteger(eventId) ||
      eventId <= 0 ||
      eventId > 2147483647
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid event id",
      });
    }

    // Validate request body
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request body",
      });
    }

    const { title, description, category, date, location, total_seats, price } =
      req.body;

    // Check if at least one updatable field exists
    if (
      title === undefined &&
      description === undefined &&
      category === undefined &&
      date === undefined &&
      location === undefined &&
      total_seats === undefined &&
      price === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "At least one field is required for update",
      });
    }

    // Validate title
    if (
      title !== undefined &&
      (typeof title !== "string" || !title.trim() || title.length > 255)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid title",
      });
    }

    // Validate description
    if (
      description !== undefined &&
      (typeof description !== "string" || !description.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid description",
      });
    }

    // Validate category
    if (
      category !== undefined &&
      (typeof category !== "string" ||
        !category.trim() ||
        category.length > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category",
      });
    }

    // Validate date
    if (
      date !== undefined &&
      (typeof date !== "string" || Number.isNaN(Date.parse(date)))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid event date",
      });
    }

    // Validate location
    if (
      location !== undefined &&
      (typeof location !== "string" || !location.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid location",
      });
    }

    // Validate total seats
    if (
      total_seats !== undefined &&
      (!Number.isInteger(total_seats) ||
        total_seats <= 0 ||
        total_seats > 2147483647)
    ) {
      return res.status(400).json({
        success: false,
        message: "Total seats must be a positive integer",
      });
    }

    // Validate price
    if (
      price !== undefined &&
      (typeof price !== "number" ||
        !Number.isFinite(price) ||
        price < 0 ||
        price > 99999999.99)
    ) {
      return res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number",
      });
    }

    // Update event
    const result = await eventService.updateEventIntoDB(eventId, organizerId, {
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
    });

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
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

      if (error.message === "Forbidden") {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to update this event",
        });
      }

      if (
        error.message ===
          "Total seats cannot be less than tickets already sold" ||
        error.message === "No fields provided for update"
      ) {
        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }
    }

    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to update event",
    });
  }
};

const deleteEvent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = req.user;

    // Check authentication
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const eventId = Number(id);

    // Validate event ID
    if (
      typeof id !== "string" ||
      !/^\d+$/.test(id) ||
      !Number.isInteger(eventId) ||
      eventId <= 0 ||
      eventId > 2147483647
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid event id",
      });
    }

    // Delete event
    const result = await eventService.deleteEventFromDB(
      eventId,
      user.id,
      user.role,
    );

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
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

      // Invalid role or ownership
      if (error.message === "Forbidden") {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to delete this event",
        });
      }

      // Confirmed bookings exist
      if (error.message === "Cannot delete event with confirmed bookings") {
        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }
    }

    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to delete event",
    });
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
