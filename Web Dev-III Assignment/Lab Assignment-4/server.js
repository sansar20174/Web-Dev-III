
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const EventEmitter = require("events");

dotenv.config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const noteRoutes = require("./routes/noteRoutes");

const app = express();

// Create HTTP server
const server = http.createServer(app);

// Create Socket.IO server
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// EventEmitter
const eventEmitter = new EventEmitter();

// Middleware
app.use(cors());
app.use(express.json());

// Database
connectDB();

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/notes", noteRoutes);

// Home route
app.get("/", (req, res) => {
    res.send("Secure Connect and Communication Platform API is Running");
});

// Serve chat frontend
app.use(express.static("public"));

// EventEmitter listener
eventEmitter.on("chatMessage", (data) => {
    console.log(`[${data.room}] ${data.username}: ${data.message}`);
});

// Socket.IO connection
io.on("connection", (socket) => {

    console.log("User connected:", socket.id);

    // Join room
    socket.on("joinRoom", (data) => {
        const room = data.room;
        const username = data.username;

        socket.join(room);

        console.log(`${username} joined room ${room}`);

        socket.to(room).emit("userJoined", {
            message: `${username} joined the chat`
        });
    });

    // Receive and broadcast message
    socket.on("chatMessage", (data) => {

        const chatData = {
            username: data.username,
            message: data.message,
            room: data.room,
            time: new Date().toLocaleTimeString()
        };

        // Trigger EventEmitter
        eventEmitter.emit("chatMessage", chatData);

        // Send message to everyone in room
        io.to(data.room).emit("message", chatData);
    });

    // Disconnect
    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
    });

});

// Start server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log("Socket.IO server is ready");
});
