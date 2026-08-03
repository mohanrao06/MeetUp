import httpStatus from "http-status";
import { User } from "../models/User.model.js";

const getTokenFromRequest = (req) => {
    const authHeader = req.headers.authorization || "";
    const [, tokenFromHeader] = authHeader.split(" ");
    return tokenFromHeader || req.body?.token || null;
};

export const requireAuth = async (req, res, next) => {
    try {
        const token = getTokenFromRequest(req);
        if (!token) {
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Authentication required" });
        }

        const user = await User.findOne({ token });
        if (!user) {
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid or expired token" });
        }

        req.user = user;
        req.token = token;
        return next();
    } catch (error) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: `Something went wrong ${error.message || error}` });
    }
};
