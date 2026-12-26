import { Schema, model } from "mongoose";

const meetingSchema = new Schema(
  {
    // Reference the owning user. We index (user_id, meetingCode) together
    // so each user's history entry stays unique while room lookups can
    // still find the shared meeting by code.
    user_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
    meetingCode: { type: String, required: true },
    host: Boolean,
    openUntil: Date,
    endedAt: Date,
    meetingTitle: { type: String, required: true },
    createdByName: { type: String, required: true },
    createdByEmail: { type: String, required: true },
    activeMembers: { type: Number, default: 0, required: true },
    attendeesCount: { type: Number, default: 0, required: true },
    lastJoinedAt: { type: Date },
    date: { type: Date, default: Date.now, required: true },
  },
  { timestamps: true },
);

meetingSchema.index({ user_id: 1, meetingCode: 1 }, { unique: true });

meetingSchema.index(
  { meetingCode: 1 },
  { unique: true, partialFilterExpression: { host: true } },
);
const Meeting = model("Meeting", meetingSchema);
export { Meeting };
