import express, { type Application, type Request, type Response } from "express";

import config from "./config/env";
import { pool } from "./config/db";
import { authRoute } from "./modules/auth/auth.route";
import cors from "cors"

const app: Application = express();
app.use(cors({
    origin: "http://localhost:3000/"
}))
app.use(express.json())


app.get('/', (req: Request, res: Response) => {
    res.send('Hello World!')
})


app.use("/api/v1/auth", authRoute)


export default app;