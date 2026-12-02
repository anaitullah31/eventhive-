import express, {
  type Application,
  type Request,
  type Response,
} from "express";

import { authRoute } from "./modules/auth/auth.route";
import cors from "cors";
import { eventRoute } from "./modules/events/event.route";
import { bookingRoute } from "./modules/booking/booking.route";

const app: Application = express();
app.use(
  cors({
    origin: "http://localhost:5000/",
  }),
);
app.use(express.json());

app.get("/", (req: Request, res: Response) => {
  res.send("Welcome to EventHive API! The server is running successfully!");
});

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);

export default app;
