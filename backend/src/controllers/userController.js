import { OAuth2Client } from "google-auth-library";
import bcrypt from "bcrypt";
import { randomBytes } from "node:crypto";
import { User } from "../models/User.model.js";
import {
  createRoom,
  getMeetingHistory,
  saveMeetingActivity,
  meetingExists as exists,
} from "../services/meeting.service.js";
import { presentMeeting } from "../presenters/meeting.presenter.js";

const google = new OAuth2Client();
const clean = (value) => (typeof value === "string" ? value.trim() : "");
const conflict = (res) =>
  res.status(409).json({
    message: "Email already registered. Use your original sign-in method.",
  });

async function session(user, res) {
  user.token = randomBytes(32).toString("hex");
  user.expiresAt = new Date(Date.now() + 604800000);
  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) return conflict(res);
    throw error;
  }
  res.json({ token: user.token, user: { name: user.name, email: user.email } });
}

export async function register(req, res) {
  const { email, password, name } = req.body ?? {};
  if (
    !clean(name) ||
    clean(name).length > 80 ||
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean(email)) ||
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  )
    return res.status(400).json({
      message:
        "Enter a name, valid email and password of 8 or more characters (max 72 bytes).",
    });
  const address = clean(email).toLowerCase();
  if (
    await User.exists({ email: address }).collation({
      locale: "en",
      strength: 2,
    })
  )
    return conflict(res);
  try {
    await User.create({
      name: clean(name),
      email: address,
      password: await bcrypt.hash(password, 12),
    });
    res.status(201).json({ message: "Account created" });
  } catch (error) {
    if (error.code === 11000) return conflict(res);
    throw error;
  }
}

export async function login(req, res) {
  const { email, password } = req.body ?? {};
  if (!clean(email) || typeof password !== "string" || !password)
    return res.status(400).json({ message: "Enter your email and password." });
  const user =
    (await User.findOne({ email: clean(email) })) ??
    (await User.findOne({ email: clean(email) }).collation({
      locale: "en",
      strength: 2,
    }));
  if (!user?.password || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ message: "Incorrect email or password." });
  return session(user, res);
}

export async function googleLogin(req, res) {
  const audience =
    process.env.GOOGLE_CLIENT_ID ??
    "326454314681-os0mum633mieogm810e6hvkmvvgstpg3.apps.googleusercontent.com";
  if (!clean(req.body?.credential).match(/^[\w-]+\.[\w-]+\.[\w-]+$/))
    return res.status(401).json({ message: "Invalid Google credential." });
  if (!audience)
    return res
      .status(503)
      .json({ message: "Google sign-in is not configured." });
  let profile;
  try {
    const ticket = await google.verifyIdToken({
      idToken: clean(req.body?.credential),
      audience,
    });
    profile = ticket.getPayload();
  } catch {
    return res
      .status(401)
      .json({ message: "Google sign-in failed. Please retry." });
  }
  if (!profile?.sub || !profile.email || profile.email_verified !== true)
    return res
      .status(401)
      .json({ message: "A verified Google email is required." });
  let user = await User.findOne({ googleId: profile.sub });
  if (!user) {
    const email = profile.email.toLowerCase();
    if (await User.exists({ email }).collation({ locale: "en", strength: 2 }))
      return conflict(res);
    user = new User({
      email,
      name: profile.name || email,
      googleId: profile.sub,
    });
  }
  return session(user, res);
}

export async function createMeeting(req, res) {
  const meeting = await createRoom(req.user, req.body?.meeting_title);
  res.status(201).json({ meeting: presentMeeting(meeting) });
}
export async function addToActivity(req, res) {
  const meeting = await saveMeetingActivity(req.user, req.body ?? {});
  res.json({ meeting: presentMeeting(meeting) });
}
export async function getAllActivity(req, res) {
  res.json({
    meetings: await getMeetingHistory(req.user._id),
  });
}
export async function meetingExists(req, res) {
  res.json({ exists: await exists(req.params.code) });
}
export async function logout(req, res) {
  await User.updateOne(
    { _id: req.user._id, token: req.token },
    { $unset: { token: 1, expiresAt: 1 } },
  );
  res.sendStatus(204);
}
