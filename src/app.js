import express from 'express';
import 'dotenv/config';
import authRoute from './routes/authRoute.js';
import userRoute from "./routes/userRoute.js";
import animalRoute from "./routes/animalRoute.js";
import visitRoute from "./routes/visitRoute.js";
import treatmentRoute from "./routes/treatmentRoute.js";
import cors from "cors";
import cookieParser from "cookie-parser";
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "../swagger.js";
import { errorMiddleware } from "./core/errorMiddleware.js";

const app = express();

app.use(cookieParser());

app.use(cors({
  origin: process.env.FRONTEND_URL,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
}));

app.use(express.json());

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/api/auth", authRoute);
app.use("/api/users", userRoute);
app.use("/api/animals", animalRoute);
app.use("/api/visits", visitRoute);
app.use("/api/treatments", treatmentRoute);

// Gestionnaire d'erreurs : doit rester après les routes
app.use(errorMiddleware);

export default app;