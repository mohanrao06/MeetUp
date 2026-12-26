import { Meeting } from "../models/meeting.model.js";

export const validCode = (code) =>
  typeof code === "string" &&
  /^(?!home$|history$|auth$|landing$)[\w-]{3,64}$/i.test(code);
export async function saveMeetingActivity(
  user,
  { meeting_code: meetingCode, meeting_title: title },
) {
  if (
    !validCode(meetingCode) ||
    (title !== undefined &&
      (typeof title !== "string" || !title.trim() || title.length > 100))
  )
    throw Object.assign(new Error("Invalid meeting code or title."), {
      statusCode: 400,
    });
  const room = await Meeting.findOne({ meetingCode });
  if (!room && !title)
    throw Object.assign(new Error("Meeting not found."), { statusCode: 404 });
  return Meeting.findOneAndUpdate(
    { user_id: user._id, meetingCode },
    {
      $set: { lastJoinedAt: new Date() },
      $setOnInsert: {
        meetingTitle: room?.meetingTitle || title?.trim(),
        createdByName: room?.createdByName || user.name,
        createdByEmail: room?.createdByEmail || user.email,
        activeMembers: room?.activeMembers ?? 0,
        attendeesCount: room?.attendeesCount ?? 0,
      },
    },
    { upsert: true, returnDocument: "after", runValidators: true },
  );
}
export const getMeetingHistory = (user_id) =>
  Meeting.find({ user_id }).sort({ lastJoinedAt: -1, date: -1 });
export const meetingExists = async (meetingCode) =>
  validCode(meetingCode) && Boolean(await Meeting.exists({ meetingCode }));
