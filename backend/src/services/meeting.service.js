import { randomBytes } from "node:crypto";
import { Meeting } from "../models/meeting.model.js";
import { presentMeeting } from "../presenters/meeting.presenter.js";

// Only the host record can admit participants. History alone never opens a room.
export const validCode = (code) =>
  typeof code === "string" &&
  /^(?!home$|history$|auth$|landing$|settings$)[\w-]{3,64}$/i.test(code);
export const openRoom = (meetingCode) => ({
  meetingCode,
  host: true,
  endedAt: null,
  openUntil: { $gt: new Date() },
});
const fail = (statusCode, message) => {
  throw Object.assign(new Error(message), { statusCode });
};

export async function createRoom(user, title) {
  if (typeof title !== "string" || !title.trim() || title.length > 100)
    fail(400, "Enter a meeting title of up to 100 characters.");
  const meetingCode = randomBytes(8).toString("hex").match(/.{4}/g).join("-");
  return Meeting.create({
    meetingCode,
    user_id: user._id,
    host: true,
    meetingTitle: title.trim(),
    createdByEmail: user.email,
    createdByName: user.name,
    lastJoinedAt: new Date(),
    openUntil: new Date(Date.now() + 30 * 60000),
  });
}
export async function saveMeetingActivity(user, { meeting_code: meetingCode }) {
  if (!validCode(meetingCode)) fail(400, "Invalid meeting code.");
  const room = await Meeting.findOne(openRoom(meetingCode));
  if (!room) fail(410, "Meeting ended or unavailable.");
  return Meeting.findOneAndUpdate(
    { user_id: user._id, meetingCode },
    {
      $set: { lastJoinedAt: new Date() },
      $setOnInsert: {
        meetingTitle: room.meetingTitle,
        createdByName: room.createdByName,
        createdByEmail: room.createdByEmail,
      },
    },
    { upsert: true, returnDocument: "after", runValidators: true },
  );
}
export async function getMeetingHistory(user_id) {
  const rows = await Meeting.find({ user_id }).sort({
    lastJoinedAt: -1,
    date: -1,
  });
  const active = new Set(
    await Meeting.distinct(
      "meetingCode",
      openRoom({ $in: rows.map((row) => row.meetingCode) }),
    ),
  );
  return rows.map((row) => ({
    ...presentMeeting(row),
    open: active.has(row.meetingCode),
    host: Boolean(row.host),
  }));
}
export const meetingExists = async (code) =>
  validCode(code) && Boolean(await Meeting.exists(openRoom(code)));

export async function endRoom(req, res) {
  const code = req.params.code;
  if (!validCode(code)) fail(400, "Invalid meeting code.");
  const host = await Meeting.findOneAndUpdate(
    { meetingCode: code, host: true, user_id: req.user._id, endedAt: null },
    { $set: { endedAt: new Date(), activeMembers: 0 } },
  );
  if (!host) fail(403, "Only the host can end an open meeting.");
  const io = req.app.locals.io;
  const room = "meeting:" + code;
  io.to(room).emit("meeting-ended");
  io.in(room).disconnectSockets(true);
  res.sendStatus(204);
}
