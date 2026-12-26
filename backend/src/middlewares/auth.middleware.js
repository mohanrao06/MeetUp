import { User } from "../models/User.model.js";

export async function requireAuth(req, res, next) {
  const token = /^Bearer ([a-f0-9]{64})$/.exec(
    req.headers.authorization || "",
  )?.[1];
  const user =
    token && (await User.findOne({ token, expiresAt: { $gt: new Date() } }));
  if (!user) return res.status(401).json({ message: "Please sign in again." });
  req.user = user;
  req.token = token;
  next();
}
