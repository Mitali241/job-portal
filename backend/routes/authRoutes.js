import express from "express";
import {
    registerUser,
    loginUser,
    getAllHRUsers,
    updateUserCredentials,
    deleteUser,
    getMe
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", protect, getMe);

// User Management (Admin Only)
router.get("/users", protect, adminOnly, getAllHRUsers);
router.put("/users/:id", protect, adminOnly, updateUserCredentials);
router.delete("/users/:id", protect, adminOnly, deleteUser);

export default router;
