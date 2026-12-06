const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  startGithubLogin,
  githubCallback
} = require("../controllers/authController");

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/github", startGithubLogin);
router.get("/github/callback", githubCallback);

module.exports = router;
