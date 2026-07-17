import { io } from "socket.io-client";

const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:4000";

// autoConnect à false : on se connecte seulement quand l'utilisateur
// a choisi son rôle et son salon (voir App.jsx)
export const socket = io(SERVER_URL, { autoConnect: false });
