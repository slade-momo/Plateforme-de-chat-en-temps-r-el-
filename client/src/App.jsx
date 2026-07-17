import { useEffect, useRef, useState } from "react";
import { socket } from "./socket";

export default function App() {
  const [joined, setJoined] = useState(false);
  const [author, setAuthor] = useState("");
  const [role, setRole] = useState("client");
  const [room, setRoom] = useState("boutique-1");

  const [messages, setMessages] = useState([]);
  const [systemLogs, setSystemLogs] = useState([]);
  const [presenceCount, setPresenceCount] = useState(0);
  const [typingUser, setTypingUser] = useState(null);
  const [draft, setDraft] = useState("");

  const bottomRef = useRef(null);
  const typingTimeout = useRef(null);

  useEffect(() => {
    function onHistory(history) {
      setMessages(history);
    }
    function onMessage(msg) {
      setMessages((prev) => [...prev, msg]);
    }
    function onSystemMessage({ text }) {
      setSystemLogs((prev) => [...prev, text]);
    }
    function onPresence({ count }) {
      setPresenceCount(count);
    }
    function onTyping({ author: who }) {
      setTypingUser(who);
      clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => setTypingUser(null), 2000);
    }

    socket.on("history", onHistory);
    socket.on("message", onMessage);
    socket.on("systemMessage", onSystemMessage);
    socket.on("presence", onPresence);
    socket.on("typing", onTyping);

    return () => {
      socket.off("history", onHistory);
      socket.off("message", onMessage);
      socket.off("systemMessage", onSystemMessage);
      socket.off("presence", onPresence);
      socket.off("typing", onTyping);
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleJoin(e) {
    e.preventDefault();
    if (!author.trim()) return;
    socket.connect();
    socket.emit("joinRoom", { room, author: author.trim(), role });
    setJoined(true);
  }

  function handleSend(e) {
    e.preventDefault();
    if (!draft.trim()) return;
    socket.emit("message", { room, author, role, text: draft });
    setDraft("");
  }

  function handleTyping(value) {
    setDraft(value);
    socket.emit("typing", { room, author });
  }

  if (!joined) {
    return (
      <div className="login-screen">
        <form className="login-card" onSubmit={handleJoin}>
          <h1>Chat boutique-client</h1>
          <label>
            Votre nom
            <input value={author} onChange={(e) => setAuthor(e.target.value)} required />
          </label>
          <label>
            Rôle
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="client">Client</option>
              <option value="conseiller">Conseiller</option>
            </select>
          </label>
          <label>
            Salon
            <input value={room} onChange={(e) => setRoom(e.target.value)} required />
          </label>
          <button type="submit">Rejoindre</button>
        </form>
      </div>
    );
  }

  return (
    <div className="chat-screen">
      <header className="chat-header">
        <div>
          <strong>Salon : {room}</strong>
          <span className="presence"> · {presenceCount} en ligne</span>
        </div>
        <span className="role-badge">{author} ({role})</span>
      </header>

      <div className="messages">
        {messages.map((m, i) => (
          <div
            key={m._id || i}
            className={`bubble ${m.author === author ? "self" : "other"} ${m.role}`}
          >
            <div className="bubble-meta">{m.author} · {m.role}</div>
            <div>{m.text}</div>
          </div>
        ))}
        {systemLogs.map((log, i) => (
          <div key={`sys-${i}`} className="system-log">{log}</div>
        ))}
        <div ref={bottomRef} />
      </div>

      {typingUser && <div className="typing-indicator">{typingUser} est en train d'écrire…</div>}

      <form className="composer" onSubmit={handleSend}>
        <input
          value={draft}
          onChange={(e) => handleTyping(e.target.value)}
          placeholder="Écrire un message…"
        />
        <button type="submit">Envoyer</button>
      </form>
    </div>
  );
}
