import express from "express";
import cors from "cors";  
import cookieParser from "cookie-parser";
import logger from "./utils/logger.js"; // ✅ IMPORT LOGGER

const app = express();

// ✅ REQUEST LOGGER (add this early)
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.url}`);
  next();
});

// basic configurations
app.use(cookieParser());
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));

// cors configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(",") || "http://localhost:5173",
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

// routes
import healthCheckRouter from "./routes/healthcheck_routes.js";
import authRoutes from "./routes/auth-routes.js";
import projectRoutes from "./routes/project-routes.js";
import taskRoutes from "./routes/tasks-routes.js";
import noteRoutes from "./routes/note-routes.js";

app.use("/api/v1/notes", noteRoutes);
app.use("/api/v1/healthCheck", healthCheckRouter);

// ⚠️ FIX (remove duplicate)
app.use("/api/v1/auth", authRoutes);
// ❌ REMOVE THIS:
// app.use("/api/v1/users", authRoutes);

app.use("/api/v1/projects", projectRoutes);
app.use("/api/v1/tasks", taskRoutes);

// base route
app.get("/", (req, res) => {
  logger.info("Base route hit");
  res.send("welcome to basecampy");
});


// 🚨 GLOBAL ERROR HANDLER (VERY IMPORTANT)
app.use((err, req, res, next) => {
  logger.error(`${err.message}`);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

export default app;