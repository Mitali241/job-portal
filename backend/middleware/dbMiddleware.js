import mongoose from "mongoose";

const checkDb = (req, res, next) => {
    // 0: disconnected, 1: connected, 2: connecting, 3: disconnecting
    if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({
            message: "Database is currently unreachable.",
            details: "This is likely due to an IP whitelist issue in MongoDB Atlas. Please ensure your current IP is whitelisted.",
            status: "Service Unavailable"
        });
    }
    next();
};

export default checkDb;
