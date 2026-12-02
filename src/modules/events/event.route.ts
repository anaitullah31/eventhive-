import { Router } from "express";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth.middleware";

const router = Router();

router.post("/", auth("organizer"), eventController.createEvent);
router.get("/", eventController.getAllEvents);

export const eventRoute = router;
