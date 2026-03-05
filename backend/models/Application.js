import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
    {
        job: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Job",
            required: true
        },
        candidate: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        status: {
            type: String,
            enum: ["pending", "shortlisted", "rejected"],
            default: "pending"
        },
        phone: {
            type: String,
            required: true
        },
        name: {
            type: String,
            required: true
        },
        email: {
            type: String,
            required: true
        },
        currentLocation: {
            type: String,
        },
        preferredLocations: {
            type: String,
        },
        experience: {
            type: String,
        },
        currentCompanyName: {
            type: String,
        },
        currentCompanyDesignation: {
            type: String,
        },
        department: {
            type: String,
        },
        role: {
            type: String,
        },
        industry: {
            type: String,
        },
        skills: {
            type: [String],
        },
        annualSalary: {
            type: String,
        },
        noticePeriod: {
            type: String,
        },
        gender: {
            type: String,
        },
        coverLetter: {
            type: String,
        },
        resumeLink: {
            type: String,
            required: true
        }
    },
    { timestamps: true }
);

export default mongoose.model("Application", applicationSchema);
