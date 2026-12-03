
const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware").verifyToken;

const {
    createNote,
    getNotes,
    getNote,
    updateNote,
    deleteNote
} = require("../controllers/noteController");

// All routes require authentication
router.use(verifyToken);

router.post("/", createNote);
router.get("/", getNotes);
router.get("/:id", getNote);
router.put("/:id", updateNote);
router.delete("/:id", deleteNote);

module.exports = router;
