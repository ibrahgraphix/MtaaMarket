// app.ts
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import routes from "./routes";
import productsRoutes from "./routes/product";
import { errorHandler } from "./middlewares/errorHandler";
import sellerRoutes from "./routes/seller";
import adminRouter from "./routes/admin";

dotenv.config();

const app = express();

const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:3000")
  .split(",")
  .map((s) => s.trim());

const corsOptions = {
  origin: (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void
  ) => {
    // If no origin (e.g. curl, Postman, server-to-server), allow it.
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    // Reject others
    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

// apply middlewares
app.use(cors(corsOptions)); // enable CORS for all routes with the options above
app.options("*", cors(corsOptions)); // explicitly handle preflight requests
app.use(express.json());

app.use("/api", routes);
app.use("/", routes);

// global error handler
app.use(errorHandler);
//Products route
app.use("/api", productsRoutes);
app.use("/api", sellerRoutes);
app.use("/api/admin", adminRouter);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
