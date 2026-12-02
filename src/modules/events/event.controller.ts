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

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
};
