
const express = require("express");
const router = express.Router();

const {
    signup,
    login
} = require("../controllers/authController");

const {
    verifyToken,
    verifyAdmin
} = require("../middleware/authMiddleware");

// Signup
router.post("/signup", signup);

// Login
router.post("/login", login);

// Protected profile
router.get("/profile", verifyToken, (req, res) => {
    res.status(200).json({
        message: "Protected route accessed successfully",
        user: req.user
    });
});

// Admin only
router.get("/admin", verifyToken, verifyAdmin, (req, res) => {
    res.status(200).json({
        message: "Welcome Admin"
    });
});

module.exports = router;
