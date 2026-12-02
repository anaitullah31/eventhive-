import express, {
  type Application,
  type Request,
  type Response,
} from "express";

import config from "./config/env";
import { pool } from "./config/db";
import { authRoute } from "./modules/auth/auth.route";
import cors from "cors";
import { eventRoute } from "./modules/events/event.route";
import { bookingRoute } from "./modules/booking/booking.route";

const app: Application = express();
app.use(
  cors({
    origin: "http://localhost:3000/",
  }),
);
app.use(express.json());

app.get("/", (req: Request, res: Response) => {
  res.send("Hello World!");
});

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);

export default app;
