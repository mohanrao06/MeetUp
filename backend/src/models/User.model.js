import { Schema } from "mongoose";
import mongoose from "mongoose";

const userSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: String,
  googleId: { type: String, unique: true, sparse: true },
  expiresAt: Date,
  token: { type: String },
});

const User = mongoose.model("User", userSchema);

export { User };
