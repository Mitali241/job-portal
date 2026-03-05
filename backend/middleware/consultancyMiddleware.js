const consultancyOnly = (req, res, next) => {
    if (req.user && (req.user.role === "admin" || req.user.role === "hr" || req.user.role === "recruiter")) {
        next();
    } else {
        res.status(403).json({ message: "Access denied. Admin or HR only." });
    }
};

export default consultancyOnly;
