import dns from "dns";
dns.setServers(["8.8.8.8"]);
dns.setDefaultResultOrder("ipv4first");

import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import resumeRoutes from "./routes/resumeRoutes.js";
import path from "path";
import checkDb from "./middleware/dbMiddleware.js";


dotenv.config();

const startServer = async () => {
  const app = express();

  // Middleware
  const allowedOrigins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000"
  ];

  app.use(cors({
    origin: function (origin, callback) {
      // allow requests with no origin (like mobile apps or curl requests)
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) === -1) {
        return callback(new Error('The CORS policy for this site does not allow access from the specified Origin.'), false);
      }
      return callback(null, true);
    },
    credentials: true,
  }));
  app.use(express.json());

  // Global DB check for all /api routes
  app.use("/api", checkDb);

  // Routes
  app.use("/api/auth", authRoutes);
  app.use("/api/jobs", jobRoutes);
  app.use("/api/applications", applicationRoutes);
  app.use("/api/resumes", resumeRoutes);

  // Serve Uploads
  const __dirname = path.resolve();
  app.use("/uploads", express.static(path.join(__dirname, "uploads")));

  let dbConnected = false;

  app.get("/", (req, res) => {
    res.json({
      status: "API Running",
      database: dbConnected ? "Connected" : "Disconnected (Check IP Whitelist)"
    });
  });

  const PORT = process.env.PORT || 5000;
  app.listen(PORT, async () => {
    console.log(`Server running on port ${PORT}`);

    // Attempt DB connection after server starts
    console.log("Connecting to Database...");
    dbConnected = await connectDB();
    if (!dbConnected) {
      console.warn("Server is running but Database is UNREACHABLE.");
    } else {
      console.log("Database connection successful.");
    }
  });
};

startServer();
