import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import mongoose from "mongoose";
import Message from "./models/Message.js";

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://mongo:27017/chatboutique";
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:3000";

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));
app.get("/health", (req, res) => res.json({ status: "ok" }));

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: CLIENT_ORIGIN, methods: ["GET", "POST"] }
});

// Connexion à MongoDB avec quelques tentatives (utile au démarrage de docker-compose)
async function connectWithRetry() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("[mongo] connecté à", MONGO_URI);
  } catch (err) {
    console.error("[mongo] échec de connexion, nouvelle tentative dans 3s...", err.message);
    setTimeout(connectWithRetry, 3000);
  }
}
connectWithRetry();

// Compteur simple de présence par salon (en mémoire)
const roomPresence = new Map(); // room -> Set(socket.id)

function addPresence(room, socketId) {
  if (!roomPresence.has(room)) roomPresence.set(room, new Set());
  roomPresence.get(room).add(socketId);
  return roomPresence.get(room).size;
}

function removePresence(room, socketId) {
  if (!roomPresence.has(room)) return 0;
  roomPresence.get(room).delete(socketId);
  return roomPresence.get(room).size;
}

io.on("connection", (socket) => {
  console.log(`[socket] connexion: ${socket.id}`);

  socket.on("joinRoom", async ({ room, author, role }) => {
    if (!room || !author || !role) return;

    socket.join(room);
    socket.data.room = room;
    socket.data.author = author;
    socket.data.role = role;

    const count = addPresence(room, socket.id);
    io.to(room).emit("presence", { room, count });

    try {
      const history = await Message.find({ room })
        .sort({ createdAt: 1 })
        .limit(100)
        .lean();
      socket.emit("history", history);
    } catch (err) {
      console.error("[history] erreur:", err.message);
    }

    socket.to(room).emit("systemMessage", {
      text: `${author} (${role}) a rejoint la conversation.`
    });
  });

  socket.on("message", async ({ room, author, role, text }) => {
    if (!room || !text?.trim()) return;

    const payload = { room, author, role, text: text.trim(), createdAt: new Date() };

    try {
      const saved = await Message.create(payload);
      io.to(room).emit("message", saved);
    } catch (err) {
      console.error("[message] erreur de sauvegarde:", err.message);
      // On diffuse quand même pour ne pas bloquer le temps réel
      io.to(room).emit("message", payload);
    }
  });

  socket.on("typing", ({ room, author }) => {
    socket.to(room).emit("typing", { author });
  });

  socket.on("disconnect", () => {
    const { room, author, role } = socket.data;
    if (room) {
      const count = removePresence(room, socket.id);
      io.to(room).emit("presence", { room, count });
      socket.to(room).emit("systemMessage", {
        text: `${author} (${role}) a quitté la conversation.`
      });
    }
    console.log(`[socket] déconnexion: ${socket.id}`);
  });
});

httpServer.listen(PORT, () => {
  console.log(`[server] en écoute sur le port ${PORT}`);
});
