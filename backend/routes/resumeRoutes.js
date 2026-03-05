import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { PDFParse } = require("pdf-parse");

import Resume from "../models/Resume.js";
import { protect } from "../middleware/authMiddleware.js";
import consultancyOnly from "../middleware/consultancyMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";

const router = express.Router();

// Multer Config
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = "uploads/";
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath);
        }
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (ext !== ".pdf") {
            return cb(new Error("Only PDFs are allowed"), false);
        }
        cb(null, true);
    }
});

// Helper function to extract data using regex
const parseResumeData = (text, filename = "") => {
    const data = {
        name: "Unknown",
        email: "",
        phone: "",
        currentLocation: "Not Specified",
        preferredLocations: "Not Specified",
        experience: "Not Specified",
        currentCompanyName: "Not Specified",
        currentCompanyDesignation: "Not Specified",
        department: "Not Specified",
        role: "Not Specified",
        industry: "Not Specified",
        skills: [],
        annualSalary: "Not Specified",
        noticePeriod: "Not Specified",
        gender: "Not Specified"
    };

    const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 0);

    // Name (usually first line or near top)
    if (lines.length > 0) data.name = lines[0];

    // Email
    const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (emailMatch) data.email = emailMatch[0];

    // Phone
    const phoneMatch = text.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
    if (phoneMatch) data.phone = phoneMatch[0];

    // Experience (Improved pattern for summaries like "Java Backend Developer with 3 years of experience")
    const expMatch = text.match(/(\d+\+?\s*(?:years?|yrs?)(?:\s+of\s+experience)?)/i);
    if (expMatch) data.experience = expMatch[1];

    // Current Location (Look for "Location:" or just common cities)
    const locMatch = text.match(/Location:\s*([^\n,]+)/i);
    if (locMatch) data.currentLocation = locMatch[1].trim();

    // Designation / Role
    // 1. Explicit labels with strict word boundaries to avoid false positives like "role-based"
    const roleMatch = text.match(/(?:^|\n)(?:\bDesignation\b|\bRole\b|\bPosition\b|\bJob Title\b|\bTitle\b|\bCurrent Role\b|\bTarget Role\b)\s*[:\-]\s*([^\n]+)/i);
    if (roleMatch) {
        const extractedRole = roleMatch[1].trim();
        data.role = extractedRole;
        data.currentCompanyDesignation = extractedRole;
    }

    // 2. Heuristic: Extract role from Professional Summary (e.g. first line after header)
    if (data.role === "Not Specified" || !data.role) {
        const summaryIndex = lines.findIndex(l => /PROFESSIONAL SUMMARY|SUMMARY/i.test(l));
        if (summaryIndex !== -1 && lines.length > summaryIndex + 1) {
            const summaryLine = lines[summaryIndex + 1];
            // Format: "Java Backend Developer with 3 years of experience"
            const roleInSummary = summaryLine.match(/^([^\n]+?)\s+with\s+\d+\+?\s+years?/i);
            if (roleInSummary) {
                data.role = roleInSummary[1].trim();
                data.currentCompanyDesignation = roleInSummary[1].trim();
            }
        }
    }

    // 3. Heuristic: Extract role from Professional Experience section
    if (data.role === "Not Specified" || !data.role) {
        const expSectionIndex = lines.findIndex(l => /PROFESSIONAL EXPERIENCE|EXPERIENCE/i.test(l));
        if (expSectionIndex !== -1 && lines.length > expSectionIndex + 1) {
            const possibleRole = lines[expSectionIndex + 1];
            // Check if it looks like a job title
            if (/(?:Engineer|Developer|Manager|Analyst|Lead|Specialist|Associate|Executive|Architect)/i.test(possibleRole)) {
                data.role = possibleRole.trim();
                data.currentCompanyDesignation = possibleRole.trim();
            }
        }
    }

    // 4. Fallback: Role Fallback from Filename
    if ((data.role === "Not Specified" || !data.role) && filename) {
        const parts = filename.split(" - ");
        if (parts.length >= 3) {
            data.role = parts[2].trim();
            if (data.currentCompanyDesignation === "Not Specified") {
                data.currentCompanyDesignation = parts[2].trim();
            }
            console.log(`Fallback: Extracted role "${data.role}" from filename "${filename}"`);
        } else if (parts.length === 2) {
            const rolePart = parts[1].replace(".pdf", "").trim();
            data.role = rolePart;
            if (data.currentCompanyDesignation === "Not Specified") {
                data.currentCompanyDesignation = rolePart;
            }
        }
    }

    // Company
    const compMatch = text.match(/(Company|Organization):\s*([^\n]+)/i);
    if (compMatch) data.currentCompanyName = compMatch[2].trim();

    // Skills
    const commonSkills = ["React", "JavaScript", "Node", "Python", "Java", "HTML", "CSS", "SQL", "MongoDB", "Express", "AWS", "Docker", "Git", "Excel", "Project Management"];
    data.skills = commonSkills.filter(skill => new RegExp(`\\b${skill}\\b`, "i").test(text));

    // Salary match
    const salaryMatch = text.match(/(Salary|CTC|LPA):\s*([^\n]+)/i);
    if (salaryMatch) data.annualSalary = salaryMatch[2].trim();

    // Notice Period
    const noticeMatch = text.match(/(Notice Period|Availability):\s*([^\n]+)/i);
    if (noticeMatch) data.noticePeriod = noticeMatch[2].trim();

    return data;
};

// @route   POST /api/resumes/upload
// @desc    Upload CV and extract data
// @access  Admin/HR
router.post("/upload", protect, consultancyOnly, upload.single("resume"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded" });
        }

        const filePath = req.file.path;
        console.log("Reading file from:", filePath);
        const dataBuffer = fs.readFileSync(filePath);

        console.log("Extracting text from PDF (v2)...");
        const parser = new PDFParse({ data: dataBuffer });
        const data = await parser.getText();
        const extractedText = data.text;
        await parser.destroy();

        console.log("Text extracted successfully. Length:", extractedText.length);

        console.log("Parsing data...");
        const parsedData = parseResumeData(extractedText, req.file.originalname);
        console.log("Parsed data:", parsedData);

        console.log("Saving to Database...");
        const newResume = await Resume.create({
            ...parsedData,
            resumeLink: `/${filePath.replace(/\\/g, '/')}`, // Normalize path for web
            uploadedBy: req.user._id
        });

        console.log("Resume saved successfully:", newResume._id);
        res.status(201).json(newResume);
    } catch (error) {
        console.error("Upload Error Details:", error);
        res.status(500).json({ message: error.message });
    }
});

// @route   GET /api/resumes
// @desc    Get all CVs
// @access  Admin/HR
router.get("/", protect, consultancyOnly, async (req, res) => {
    try {
        console.log(`Fetching resumes for user: ${req.user.email} (Role: ${req.user.role})`);
        const resumes = await Resume.find().sort({ createdAt: -1 });
        res.json(resumes);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   PATCH /api/resumes/:id
// @desc    Update a resume record
// @access  Admin/HR
router.patch("/:id", protect, consultancyOnly, async (req, res) => {
    try {
        const resume = await Resume.findById(req.params.id);
        if (!resume) {
            return res.status(404).json({ message: "Resume not found" });
        }

        // Update fields provided in req.body
        const updates = req.body;
        Object.keys(updates).forEach(key => {
            if (key !== "_id" && key !== "resumeLink" && key !== "uploadedBy") {
                resume[key] = updates[key];
            }
        });

        const updatedResume = await resume.save();
        res.json(updatedResume);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   DELETE /api/resumes/:id
// @desc    Delete a CV
// @access  Admin
router.delete("/:id", protect, adminOnly, async (req, res) => {
    try {
        const resume = await Resume.findById(req.params.id);
        if (!resume) {
            return res.status(404).json({ message: "Resume not found" });
        }

        // Delete file from filesystem
        const filePath = path.join(process.cwd(), resume.resumeLink);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        await resume.deleteOne();
        res.json({ message: "Resume deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
