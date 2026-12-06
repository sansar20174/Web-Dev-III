const express = require("express");
const router = express.Router();

const { getAdminOverview, getUsers } = require("../controllers/adminController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// Every admin endpoint requires a valid JWT and the admin role.
router.use(protect, authorizeRoles("admin"));

router.get("/overview", getAdminOverview);
router.get("/users", getUsers);

module.exports = router;
