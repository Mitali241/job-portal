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
        gender: "Not Specified",
        qualification: "Not Specified"
    };

    const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 0);
    const fullText = text.replace(/\n/g, " ");

    const extractByHeader = (regex, maxLength = 60) => {
        const match = fullText.match(regex);
        if (match && match[1]) {
            let extracted = match[1].trim();
            extracted = extracted.split(/(?:\bEmail\b|\bPhone\b|\bMobile\b|\bContact\b|\bLocation\b|\bAddress\b|\bExperience\b|\bSkills\b|\bEducation\b)/i)[0].trim();
            if (extracted.length > 0 && extracted.length < maxLength) return extracted;
        }
        return null;
    };

    // 1. Name
    let nameFound = false;
    for (let i = 0; i < Math.min(10, lines.length); i++) {
        const line = lines[i].replace(/[^a-zA-Z\s.-]/g, "").trim();
        if (/^(RESUME|CURRICULUM VITAE|CV|BIO[\s-]?DATA|PROFILE|\s*$)/i.test(line)) continue;
        if (/^[A-Z][a-z]+(?:\s+[A-Z]\.?|\s+[A-Z][a-z]+){1,3}$/.test(line) && line.split(" ").length <= 4) {
            data.name = line;
            nameFound = true;
            break;
        }
    }
    if (!nameFound && lines.length > 0) {
        const firstLine = lines.find(l => !/^(RESUME|CURRICULUM VITAE|CV|BIO[\s-]?DATA|PROFILE|[\W_]+)$/i.test(l));
        if (firstLine) data.name = firstLine.substring(0, 50).trim();
    }

    // 2. Email
    const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (emailMatch) data.email = emailMatch[0];

    // 3. Phone
    const phoneMatch = text.match(/(?:(?:\+|0{0,2})91[\s-]?)?\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{4}|\b\d{10}\b/);
    if (phoneMatch) data.phone = phoneMatch[0].trim();

    // 4. Experience
    const expHeaded = extractByHeader(/(?:Total\s+)?Experience\s*[:\-]\s*([^\n|]+)/i, 30);
    if (expHeaded) {
        data.experience = expHeaded;
    } else {
        const expMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?|\+?\s*years?)(?:\s+of\s+experience)?/i);
        if (expMatch) {
            data.experience = expMatch[1] + " Years";
        } else if (/\b(?:Fresher|Fresh Graduate|Graduating|Entry Level)\b/i.test(text)) {
            data.experience = "Fresher";
        }
    }

    // 5. Location
    const locHeaded = extractByHeader(/(?:Location|Address|City)\s*[:\-]\s*([^\n|]+)/i, 50);
    const majorCities = ["Mumbai", "Pune", "Delhi", "Bengaluru", "Bangalore", "Hyderabad", "Chennai", "Kolkata", "Noida", "Gurgaon", "Ahmedabad", "Jaipur", "Lucknow", "Chandigarh"];
    if (locHeaded) {
        data.currentLocation = locHeaded;
    } else {
        const cityMatch = new RegExp(`\\b(${majorCities.join("|")})\\b`, "i").exec(fullText);
        if (cityMatch) data.currentLocation = cityMatch[1];
    }

    // 6. Role / Designation
    const roleHeaded = extractByHeader(/(?:Designation|Role|Position|Job Title|Title|Current Role|Target Role)\s*[:\-]\s*([^\n|]+)/i, 50);
    if (roleHeaded) {
        data.role = roleHeaded;
        data.currentCompanyDesignation = roleHeaded;
    } else {
        const commonTitles = ["Java Developer", "Software Engineer", "Frontend Developer", "Backend Developer", "Full Stack Developer", "Data Scientist", "Manager", "Analyst", "Lead", "Specialist", "Associate", "Executive", "Architect", "Consultant", "Designer", "Administrator"];
        const titleRegex = new RegExp(`(?:[^\\n]*\\b(?:${commonTitles.join("|")})\\b[^\\n]*)`, "gi");
        const matches = text.match(titleRegex);
        if (matches) {
            const bestMatch = matches.find(m => /(?:Present|Currently|Till Date)/i.test(m)) || matches[0];
            data.role = bestMatch.split(/[\-\|\,]/)[0].trim().substring(0, 50);
            data.currentCompanyDesignation = data.role;
        }
    }

    // Company
    const compHeaded = extractByHeader(/(?:Current\s+)?(?:Company|Organization|Current Employer|Employer)\s*[:\-]\s*([^\n|]+)/i, 50);
    if (compHeaded) {
        data.currentCompanyName = compHeaded;
    } else {
        const structuralMatch = text.match(/([^\n]+?)\s*[\-\|]\s*([^\n]+?)\s*[\-\|]\s*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*.*\s*to\s*(?:Present|Current|Till Date)/i);
        if (structuralMatch) {
            data.currentCompanyName = structuralMatch[2].trim().substring(0, 50);
        }
    }

    // 7. Qualification / Education
    const qualHeaded = extractByHeader(/(?:Qualification|Highest\s+Education|Degree|Academic|Course)\s*[:\-]\s*([^\n|]+)/i, 60);
    if (qualHeaded) {
        data.qualification = qualHeaded;
    } else {
        const degrees = ["B.Tech", "M.Tech", "MCA", "BCA", "MBA", "B.E", "M.E", "B.Sc", "M.Sc", "Ph.D", "Diploma", "B.Com", "M.Com", "BBA", "B.A", "M.A", "PGDM"];
        for (const degree of degrees) {
            if (new RegExp(`\\b${degree.replace(/\\./g, "\\.")}\\b`, "i").test(text)) {
                data.qualification = degree;
                break;
            }
        }
    }

    // 8. Skills
    const commonSkillsDict = [
        "React", "JavaScript", "Node.js", "Node", "Python", "Java", "HTML", "CSS", "SQL", "MySQL", "MongoDB", "Express", "AWS", "Docker", "Git", "Excel", "Project Management",
        "TypeScript", "Angular", "Vue", "Spring Boot", "C\\+\\+", "C#", ".NET", "PHP", "Laravel", "Ruby", "Go", "Kubernetes", "Azure", "GCP", "Linux",
        "Sales", "Marketing", "SEO", "SEM", "Content Writing", "Design", "Figma", "Photoshop", "Illustrator", "Accounting", "Tally", "HR", "Recruitment",
        "Communication", "Leadership", "Agile", "Scrum", "Jira", "Jenkins", "CI/CD", "Testing", "Selenium", "Cypress", "Machine Learning", "Data Science",
        "NLP", "Blockchain", "Cybersecurity", "REST API", "GraphQL", "Redux", "Tailwind CSS", "Bootstrap", "Microservices"
    ];
    let dictSkills = commonSkillsDict.filter(skill => new RegExp(`\\b${skill}\\b`, "i").test(text));

    // Explicit Skills paragraph extraction
    const skillsBlockMatch = fullText.match(/(?:Technical\s+Skills|Key\s+Skills|Skills(?:\s+Set)?)\s*[:\-]?\s*([^]{20,250}?)(?:\bExperience\b|\bEducation\b|\bWork\s+History\b|\bProjects\b|\bCertifications\b|\bLanguages\b|$)/i);
    if (skillsBlockMatch && skillsBlockMatch[1]) {
        const rawSkillsText = skillsBlockMatch[1];
        // Split by commas, bullets, newlines
        const rawList = rawSkillsText.split(/[,|•\n:]|and /i).map(s => s.trim().replace(/^[^a-zA-Z0-9.\+#]+|[^a-zA-Z0-9.\+#]+$/g, "")).filter(s => s.length > 1 && s.length < 25);
        const cleanedSkills = rawList.filter(s => !/^(and|with|in|for|the|of|a|an)$/i.test(s) && s.split(" ").length <= 3);
        dictSkills = [...new Set([...dictSkills, ...cleanedSkills])];
    }

    // Fallback cleanup if array is just garbage sentences
    const cleanDictSkills = dictSkills.filter(s => s.split(" ").length <= 4);
    data.skills = cleanDictSkills.slice(0, 20); // Limit to top 20 items

    // 9. Salary
    const salHeaded = extractByHeader(/(?:Salary|CTC|LPA|Annual Salary|Current CTC|Expected CTC)\s*[:\-]\s*([^\n|]+)/i, 30);
    if (salHeaded) data.annualSalary = salHeaded;

    // 10. Notice Period
    const npHeaded = extractByHeader(/(?:Notice Period|Availability|Joining|Can join in)\s*[:\-]\s*([^\n|.,]+)/i, 30);
    if (npHeaded) {
        data.noticePeriod = npHeaded;
    } else if (/(?:Immediately Available|Immediate Joiner|Serve Notice Period|Serving Notice Period)/i.test(text)) {
        data.noticePeriod = /(?:Immediately Available|Immediate Joiner)/i.test(text) ? "Immediate" : "Serving Notice";
    }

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
