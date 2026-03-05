import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import consultancyOnly from "../middleware/consultancyMiddleware.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";



const router = express.Router();


// ✅ GET JOBS FOR CONSULTANCY DASHBOARD (Admin/HR see everything)
router.get("/my-jobs", protect, consultancyOnly, async (req, res) => {
    try {
        const jobs = await Job.find().populate("createdBy", "name email");
        res.json(jobs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// ✅ CREATE JOB (Protected - Consultancy only)
router.post("/", protect, consultancyOnly, async (req, res) => {
    try {
        const job = await Job.create({
            ...req.body,
            createdBy: req.user._id
        });

        res.status(201).json(job);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});


// ✅ GET ALL JOBS (Public)
router.get("/", async (req, res) => {
    try {
        const jobs = await Job.find().populate("createdBy", "name email");
        res.json(jobs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// ✅ GET SINGLE JOB
router.get("/:id", async (req, res) => {
    try {
        const job = await Job.findById(req.params.id)
            .populate("createdBy", "name email");

        if (!job) {
            return res.status(404).json({ message: "Job not found" });
        }

        res.json(job);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// ✅ UPDATE JOB (Protected - Consultancy only)
router.put("/:id", protect, consultancyOnly, async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({ message: "Job not found" });
        }

        if (job.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized" });
        }

        const updatedJob = await Job.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );

        res.json(updatedJob);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});


// ✅ DELETE JOB (Protected - Admin only)
router.delete("/:id", protect, adminOnly, async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({ message: "Job not found" });
        }

        if (job.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized" });
        }

        await job.deleteOne();

        res.json({ message: "Job deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
