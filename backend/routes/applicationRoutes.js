import express from "express";
import Application from "../models/Application.js";
import { protect } from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import consultancyOnly from "../middleware/consultancyMiddleware.js";
import Job from "../models/Job.js";

const router = express.Router();

// ✅ GET APPLICATIONS FOR ADMIN (Jobs created by this admin)
router.get("/", protect, consultancyOnly, async (req, res) => {
    try {
        // Find all applications (HR and Admin see everything)
        const applications = await Application.find()
            .populate("job", "title company location salary")
            .populate("candidate", "name email");

        // Format response to match frontend expectations
        const formattedApps = applications.map(app => ({
            _id: app._id,
            applicantName: app.name || app.candidate?.name || "Anonymous",
            applicantEmail: app.email || app.candidate?.email || "No Email",
            applicantPhone: app.phone || "N/A",
            job: app.job, // Return full populated job object
            jobTitle: app.job?.title || "Unknown Position", // Keep for backward compatibility
            status: app.status,
            createdAt: app.createdAt,
            coverLetter: app.coverLetter,
            resumeLink: app.resumeLink,
            currentLocation: app.currentLocation,
            preferredLocations: app.preferredLocations,
            experience: app.experience,
            currentCompanyName: app.currentCompanyName,
            currentCompanyDesignation: app.currentCompanyDesignation,
            department: app.department,
            role: app.role,
            industry: app.industry,
            skills: app.skills,
            annualSalary: app.annualSalary,
            noticePeriod: app.noticePeriod,
            gender: app.gender
        }));

        res.json(formattedApps);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// ✅ GET APPLICATIONS FOR CANDIDATE (Applications submitted by this candidate)
router.get("/my", protect, async (req, res) => {
    try {
        if (req.user.role !== "candidate") {
            return res.status(403).json({ message: "Only candidates can view their applications" });
        }

        const applications = await Application.find({ candidate: req.user._id })
            .populate("job", "title company location salary");

        // Format response to match frontend expectations
        const formattedApps = applications.map(app => ({
            _id: app._id,
            applicantName: app.name || app.candidate?.name || "Anonymous",
            applicantEmail: app.email || app.candidate?.email || "No Email",
            applicantPhone: app.phone || "N/A",
            job: app.job, // Return full populated job object
            jobTitle: app.job?.title || "Unknown Position", // Keep for backward compatibility
            status: app.status,
            createdAt: app.createdAt,
            coverLetter: app.coverLetter,
            resumeLink: app.resumeLink,
            currentLocation: app.currentLocation,
            preferredLocations: app.preferredLocations,
            experience: app.experience,
            currentCompanyName: app.currentCompanyName,
            currentCompanyDesignation: app.currentCompanyDesignation,
            department: app.department,
            role: app.role,
            industry: app.industry,
            skills: app.skills,
            annualSalary: app.annualSalary,
            noticePeriod: app.noticePeriod,
            gender: app.gender
        }));

        res.json(formattedApps);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// ✅ APPLY FOR JOB (Candidate only)
router.post("/:jobId", protect, async (req, res) => {
    if (req.user.role !== "candidate") {
        return res.status(403).json({ message: "Only candidates can apply" });
    }

    try {
        const {
            phone,
            name,
            email,
            currentLocation,
            preferredLocations,
            experience,
            currentCompanyName,
            currentCompanyDesignation,
            department,
            role,
            industry,
            skills,
            annualSalary,
            noticePeriod,
            gender,
            coverLetter,
            resumeLink
        } = req.body;

        const application = await Application.create({
            job: req.params.jobId,
            candidate: req.user._id,
            phone,
            name,
            email,
            currentLocation,
            preferredLocations,
            experience,
            currentCompanyName,
            currentCompanyDesignation,
            department,
            role,
            industry,
            skills,
            annualSalary,
            noticePeriod,
            gender,
            coverLetter,
            resumeLink
        });
        res.status(201).json(application);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// ✅ UPDATE APPLICATION STATUS (Admin only)
router.patch("/:id/status", protect, consultancyOnly, async (req, res) => {
    try {
        const { status } = req.body;

        // Use findByIdAndUpdate to update only the status field
        // This avoids triggering validation for other required fields during .save()
        const application = await Application.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        ).populate("job");

        if (!application) {
            return res.status(404).json({ message: "Application not found" });
        }

        res.json(application);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

export default router;
