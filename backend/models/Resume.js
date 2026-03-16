import mongoose from "mongoose";

const resumeSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true
        },
        email: {
            type: String,
        },
        phone: {
            type: String,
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
        qualification: {
            type: String,
        },
        resumeLink: {
            type: String,
            required: true
        },
        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    { timestamps: true }
);

export default mongoose.model("Resume", resumeSchema);
