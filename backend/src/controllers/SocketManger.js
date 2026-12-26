import { User } from "../models/User.model.js";
import { Server } from "socket.io";
import { Meeting } from "../models/meeting.model.js";
import { validCode, openRoom } from "../services/meeting.service.js";

export function connectToSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL?.trim().replace(/\/+$/, "") || "*",
    },
    maxHttpBufferSize: 128000,
  });
  const chats = new Map();
  // Renew live calls, but let abandoned rooms expire after a short reconnect window.
  const renew = setInterval(() => {
    const codes = [...io.sockets.adapter.rooms.keys()]
      .filter((key) => key.startsWith("meeting:"))
      .map((key) => key.slice(8));
    if (codes.length)
      Meeting.updateMany(openRoom({ $in: codes }), {
        $set: { openUntil: new Date(Date.now() + 120000) },
      }).catch(() => console.error("Room renewal failed"));
  }, 30000);
  renew.unref();
  server.once("close", () => clearInterval(renew));
  function stats(room, code, joined) {
    const activeMembers = io.sockets.adapter.rooms.get(room)?.size || 0;
    Meeting.updateMany(openRoom(code), {
      $set: { activeMembers, openUntil: new Date(Date.now() + 120000) },
      ...(joined ? { $inc: { attendeesCount: 1 } } : {}),
    }).catch(() => console.error("Could not update attendance"));
  }
  io.on("connection", (socket) => {
    let room,
      code,
      name,
      pending = false;
    socket.on("join-call", async (key, label, token) => {
      if (room || pending) return;
      pending = true;
      try {
        const user =
          typeof token === "string" &&
          /^[a-f0-9]{64}$/.test(token) &&
          (await User.findOne({ token, expiresAt: { $gt: new Date() } }));
        const meeting =
          validCode(key) && (await Meeting.findOne(openRoom(key)));
        if (!socket.connected) return;
        if (!meeting) return socket.emit("join-denied");
        code = key;
        room = "meeting:" + key;
        name =
          user?.name ||
          (typeof label === "string" && label.trim().slice(0, 80)) ||
          "Guest";
        socket.data.name = name;

        if (!(await Meeting.exists(openRoom(key)))) {
          socket.emit("meeting-ended");
          socket.disconnect(true);
          return;
        }
        if (!socket.connected) return;
        socket.join(room);
        socket.emit("meeting-meta", {
          meeting_title: meeting.meetingTitle,
          host: Boolean(user && meeting.user_id.equals(user._id)),
        });
        const members = [...io.sockets.adapter.rooms.get(room)];
        const names = Object.fromEntries(
          members.map((id) => [id, io.sockets.sockets.get(id).data.name]),
        );
        io.to(room).emit("user-joined", socket.id, members, names);
        for (const entry of chats.get(room) || [])
          socket.emit("chat-message", ...entry);
        stats(room, code, true);
      } catch {
        socket.emit("join-denied");
      } finally {
        pending = false;
      }
    });
    let lastReaction = 0;
    socket.on("reaction", (emoji) => {
      if (
        !room ||
        pending ||
        Date.now() - lastReaction < 650 ||
        !["👍", "❤️", "😂", "👏", "🎉", "🤔"].includes(emoji)
      )
        return;
      lastReaction = Date.now();
      io.to(room).emit("reaction", { emoji, name });
    });
    socket.on("signal", (id, message) => {
      const peer = io.sockets.sockets.get(id);
      if (
        room &&
        !pending &&
        peer?.rooms.has(room) &&
        typeof message === "string"
      )
        peer.emit("signal", socket.id, message);
    });
    socket.on("chat-message", (message) => {
      if (
        !room ||
        pending ||
        typeof message !== "string" ||
        !message.trim() ||
        message.length > 2000
      )
        return;
      const entry = [message.trim(), name, socket.id];
      chats.set(room, [...(chats.get(room) || []).slice(-99), entry]);
      io.to(room).emit("chat-message", ...entry);
    });
    socket.on("disconnect", () => {
      if (!room) return;
      io.to(room).emit("user-left", socket.id);
      if (!io.sockets.adapter.rooms.has(room)) chats.delete(room);
      stats(room, code, false);
    });
  });
  return io;
}
