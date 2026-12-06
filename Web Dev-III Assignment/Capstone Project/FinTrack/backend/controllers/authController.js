const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Please provide all fields" });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
    }
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ success: false, message: "User already exists" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword });
    res.status(201).json({
      success: true,
      message: "Registration successful",
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !user.password || !password || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );
    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const startGithubLogin = (req, res) => {
  if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
    return res.status(500).send("GitHub OAuth is not configured on the server.");
  }
  const state = crypto.randomBytes(32).toString("hex");
  res.cookie("github_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 10 * 60 * 1000
  });
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: process.env.GITHUB_CALLBACK_URL || "http://localhost:5000/api/auth/github/callback",
    scope: "read:user user:email",
    state
  });
  res.redirect("https://github.com/login/oauth/authorize?" + params.toString());
};

const githubCallback = async (req, res) => {
  const frontendUrl = process.env.CLIENT_URL || process.env.FRONTEND_URL || "http://localhost:5173";
  try {
    const { code, state, error } = req.query;
    const savedState = req.cookies.github_oauth_state;
    res.clearCookie("github_oauth_state", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production"
    });

    if (error || !code || !state || !savedState || state !== savedState) {
      return res.redirect(frontendUrl + "/login?oauth_error=github_cancelled");
    }

    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: process.env.GITHUB_CALLBACK_URL || "http://localhost:5000/api/auth/github/callback"
      })
    });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenData.access_token) {
      throw new Error("GitHub token exchange failed");
    }

    const githubHeaders = {
      Authorization: "Bearer " + tokenData.access_token,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "FinTrack"
    };
    const profileResponse = await fetch("https://api.github.com/user", { headers: githubHeaders });
    if (!profileResponse.ok) throw new Error("Could not retrieve GitHub profile");
    const profile = await profileResponse.json();

    const emailResponse = await fetch("https://api.github.com/user/emails", { headers: githubHeaders });
    if (!emailResponse.ok) throw new Error("Could not retrieve verified GitHub email");
    const emails = await emailResponse.json();
    const primaryEmail = emails.find((item) => item.primary && item.verified)?.email;
    if (!primaryEmail) throw new Error("Your GitHub account needs a verified email address.");

    let user = await User.findOne({
      $or: [{ githubId: String(profile.id) }, { email: primaryEmail.toLowerCase() }]
    });

    if (user) {
      if (user.githubId && user.githubId !== String(profile.id)) {
        throw new Error("This email is already linked to another GitHub account.");
      }
      user.githubId = String(profile.id);
      if (!user.name) user.name = profile.name || profile.login;
      await user.save();
    } else {
      user = await User.create({
        name: profile.name || profile.login,
        email: primaryEmail.toLowerCase(),
        githubId: String(profile.id),
        password: null,
        role: "user"
      });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );
    const userData = encodeURIComponent(JSON.stringify({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }));
    res.redirect(frontendUrl + "/oauth/callback#token=" + encodeURIComponent(token) + "&user=" + userData);
  } catch (err) {
    console.error("GitHub OAuth error:", err.message);
    res.redirect(frontendUrl + "/login?oauth_error=github_failed");
  }
};

module.exports = { registerUser, loginUser, startGithubLogin, githubCallback };
