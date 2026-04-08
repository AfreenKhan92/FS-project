
import express from "express";
import cors from "cors";  
import cookieParser from "cookie-parser";

const app = express();
//basic configurations
app.use(cookieParser());
app.use(express.json({limit: "16kb"}));
app.use(express.urlencoded({extended: true, limit: "16kb"}));
app.use(express.static("public"));

//cors configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(",") || "http://localhost:5173",
  credentials: true,
  methods: ["GET", "POST", "PUT","PATCH", "DELETE","OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

import healthCheckRouter from "./routes/healthcheck_routes.js";
import authRoutes from "./routes/auth-routes.js";
import projectRoutes from "./routes/project-routes.js";
app.use("/api/v1/healthCheck", healthCheckRouter);
app.use("/api/v1/users", authRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/projects", projectRoutes);

app.get("/", (req, res) => {
  res.send("welcome to basecampy");
});

export default app;