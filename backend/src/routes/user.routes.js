import { Router } from "express";
import {
  register,
  login,
  addToActivity,
  getAllActivity,
  meetingExists,
  googleLogin,
  logout,
} from "../controllers/userController.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.route("/login").post(login);
router.route("/register").post(register);
router.route("/add_to_activity").post(requireAuth, addToActivity);
router.route("/get_all_activity").get(requireAuth, getAllActivity);
router.route("/meeting_exists/:code").get(meetingExists);
router.post("/google", googleLogin);
router.post("/logout", requireAuth, logout);

export default router;
