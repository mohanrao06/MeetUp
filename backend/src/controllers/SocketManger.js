import { Server } from "socket.io";
import { Meeting } from "../models/meeting.model.js";
import { validCode } from "../services/meeting.service.js";

export function connectToSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL?.trim().replace(/\/+$/, "") || "*",
    },
    maxHttpBufferSize: 128000,
  });
  const chats = new Map();
  function stats(room, code, joined) {
    const activeMembers = io.sockets.adapter.rooms.get(room)?.size || 0;
    Meeting.updateMany(
      { meetingCode: code },
      {
        $set: { activeMembers },
        ...(joined ? { $inc: { attendeesCount: 1 } } : {}),
      },
    ).catch(() => console.error("Could not update attendance"));
  }
  io.on("connection", (socket) => {
    let room,
      code,
      name,
      pending = false;
    socket.on("join-call", async (key, label) => {
      if (room || pending) return;
      pending = true;
      try {
        const meeting =
          validCode(key) && (await Meeting.findOne({ meetingCode: key }));
        if (!socket.connected) return;
        if (!meeting) return socket.emit("join-denied");
        code = key;
        room = "meeting:" + key;
        name =
          (typeof label === "string" && label.trim().slice(0, 80)) || "Guest";
        socket.data.name = name;
        socket.join(room);
        const members = [...io.sockets.adapter.rooms.get(room)];
        const names = Object.fromEntries(
          members.map((id) => [id, io.sockets.sockets.get(id).data.name]),
        );
        socket.emit("meeting-meta", { meeting_title: meeting.meetingTitle });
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
    socket.on("signal", (id, message) => {
      const peer = io.sockets.sockets.get(id);
      if (room && peer?.rooms.has(room) && typeof message === "string")
        peer.emit("signal", socket.id, message);
    });
    socket.on("chat-message", (message) => {
      if (
        !room ||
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
