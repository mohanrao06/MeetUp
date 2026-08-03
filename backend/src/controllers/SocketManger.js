import { Server } from "socket.io";
import { Meeting } from "../models/meeting.model.js";

// In-memory state for active calls. A real deployment would back this with
// Redis so multiple node processes can share rooms; for the dev setup a
// single-process Map is fine.
const connections = {};
const messages = {};
const timeOnline = {};

// Convenience: find the room a socket is currently in.
const findRoomForSocket = (socketId) => {
    for (const [room, members] of Object.entries(connections)) {
        if (members.includes(socketId)) return room;
    }
    return null;
};

const emitRoomStats = async (io, meetingCode) => {
    const meeting = await Meeting.findOne({ meetingCode });
    if (!meeting) return;

    io.to(meetingCode).emit("meeting-meta", {
        meeting_code: meeting.meetingCode,
        meeting_title: meeting.meetingTitle,
        created_by_name: meeting.createdByName,
        created_by_email: meeting.createdByEmail,
        active_members: meeting.activeMembers ?? 0,
        attendees_count: meeting.attendeesCount ?? 0,
        created_at: meeting.date,
        last_joined_at: meeting.lastJoinedAt ?? null,
    });
};

export const connectToSocket = (server) => {
    const io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"],
            allowedHeaders: ["*"],
            credentials: true,
        },
    });

    io.on("connection", (socket) => {
        console.log(`socket connected: ${socket.id}`);

        socket.on("join-call", (path) => {
            if (!path) return;
            Meeting.exists({ meetingCode: path })
                .then((exists) => {
                    if (!exists) {
                        io.to(socket.id).emit("join-denied", path);
                        socket.disconnect(true);
                        return;
                    }

                    if (!connections[path]) connections[path] = [];
                    if (!connections[path].includes(socket.id)) {
                        connections[path].push(socket.id);
                    }
                    timeOnline[socket.id] = new Date();

                    socket.join(path);
                    Meeting.updateMany(
                        { meetingCode: path },
                        {
                            $inc: { activeMembers: 1, attendeesCount: 1 },
                            $set: { lastJoinedAt: new Date() },
                        }
                    )
                        .then(() => emitRoomStats(io, path))
                        .catch((error) => console.error("Failed to update room stats:", error));

                    // Tell every existing member that a new peer has joined, and
                    // pass them the full member list so the joiner can create a peer
                    // connection to each one.
                    for (const memberId of connections[path]) {
                        io.to(memberId).emit("user-joined", socket.id, connections[path]);
                    }

                    // Replay any prior chat history for this room to the new joiner.
                    if (messages[path]) {
                        for (const m of messages[path]) {
                            io.to(socket.id).emit(
                                "chat-message",
                                m.data,
                                m.sender,
                                m["socket-id-sender"]
                            );
                        }
                    }
                })
                .catch((error) => {
                    console.error("Failed to validate meeting room:", error);
                    io.to(socket.id).emit("join-denied", path);
                    socket.disconnect(true);
                });
        });

        // WebRTC signalling: relay SDP/ICE from one peer to another.
        socket.on("signal", (toId, message) => {
            io.to(toId).emit("signal", socket.id, message);
        });

        socket.on("chat-message", (data, sender) => {
            const room = findRoomForSocket(socket.id);
            if (!room) return;
            if (!messages[room]) messages[room] = [];
            messages[room].push({
                sender,
                data,
                "socket-id-sender": socket.id,
            });
            for (const memberId of connections[room]) {
                io.to(memberId).emit("chat-message", data, sender, socket.id);
            }
        });

        socket.on("disconnect", () => {
            // Track how long the user was online (currently unused, but kept
            // for future analytics).
            if (timeOnline[socket.id]) {
                const _diffTime = Math.abs(timeOnline[socket.id] - new Date());
            }
            const room = findRoomForSocket(socket.id);
            if (!room) return;

            Meeting.updateMany(
                { meetingCode: room },
                { $inc: { activeMembers: -1 } }
            )
                .then(() => emitRoomStats(io, room))
                .catch((error) => console.error("Failed to update room stats:", error));

            // Notify remaining members.
            for (const memberId of connections[room]) {
                io.to(memberId).emit("user-left", socket.id);
            }

            // Remove the socket from its room; clean up the room if empty.
            const index = connections[room].indexOf(socket.id);
            if (index !== -1) connections[room].splice(index, 1);
            if (connections[room].length === 0) {
                delete connections[room];
                delete messages[room];
            }
            delete timeOnline[socket.id];
        });
    });

    return io;
};

