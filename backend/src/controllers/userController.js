import { User } from "../models/User.model.js";
import httpStatus from "http-status";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { Meeting } from "../models/meeting.model.js";

const formatMeeting = (meeting) => ({
    meeting_code: meeting.meetingCode,
    meeting_title: meeting.meetingTitle,
    created_by_name: meeting.createdByName,
    created_by_email: meeting.createdByEmail,
    active_members: meeting.activeMembers ?? 0,
    attendees_count: meeting.attendeesCount ?? 0,
    created_at: meeting.date,
    last_joined_at: meeting.lastJoinedAt ?? null,
});

//login
const login=async(req,res)=>{
    const {email,password}=req.body;
    if(!email || !password){
        return res.status(400).json({message:"Pls eneter..."})
    }
    try {
        const user =  await User.findOne({email});
        if(!user){
            return res.status(httpStatus.NOT_FOUND).json({message:"User Not Found"});
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if(isMatch){
            let token = crypto.randomBytes(20).toString("hex");
            user.token=token;
            await user.save();
            return res.status(httpStatus.OK).json({
                token,
                user: {
                    name: user.name,
                    email: user.email,
                },
            })
        }else{
            return res.status(httpStatus.UNAUTHORIZED).json({message:"invalid UserName or password"})
        }
        
    } catch (e) {
        return res.status(500).json({message:`Somthing went wrong ${e}`})
    }
}


const addToActivity = async (req, res) => {
    try {
        const user = req.user;

        const meetingCode = req.body?.meeting_code || req.body?.meetingCode || req.body?.code;
        if (!meetingCode) {
            return res.status(httpStatus.BAD_REQUEST).json({ message: "meeting_code is required" });
        }

        const existingRoom = await Meeting.findOne({ meetingCode });
        const meetingTitle = req.body?.meeting_title || req.body?.meetingTitle || existingRoom?.meetingTitle || meetingCode;
        const createdByName = existingRoom?.createdByName || user.name;
        const createdByEmail = existingRoom?.createdByEmail || user.email;
        const activeMembers = existingRoom?.activeMembers ?? 0;
        const attendeesCount = existingRoom?.attendeesCount ?? 0;

        const meeting = await Meeting.findOneAndUpdate(
            { user_id: user._id, meetingCode },
            {
                $set: {
                    meetingTitle,
                    createdByName,
                    createdByEmail,
                    activeMembers,
                    attendeesCount,
                    lastJoinedAt: new Date(),
                },
                $setOnInsert: {
                    user_id: user._id,
                    meetingCode,
                    date: new Date(),
                },
            },
            { upsert: true, new: true }
        );

        return res.status(httpStatus.OK).json({
            message: "Meeting saved",
            meeting: formatMeeting(meeting),
        });
    } catch (e) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: `Something went wrong ${e.message || e}` });
    }
};

const getAllActivity = async (req, res) => {
    try {
        const user = req.user;

        const meetings = await Meeting.find({ user_id: user._id }).sort({ date: -1 });
        return res.status(httpStatus.OK).json({
            meetings: meetings.map(formatMeeting),
        });
    } catch (e) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: `Something went wrong ${e.message || e}` });
    }
};

const meetingExists = async (req, res) => {
    try {
        const meetingCode = req.params?.code;
        if (!meetingCode) {
            return res.status(httpStatus.BAD_REQUEST).json({ message: "Meeting code is required" });
        }

        const exists = await Meeting.exists({ meetingCode });
        return res.status(httpStatus.OK).json({ exists: Boolean(exists) });
    } catch (e) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: `Something went wrong ${e.message || e}` });
    }
};

const meetingDetails = async (req, res) => {
    try {
        const meetingCode = req.params?.code;
        if (!meetingCode) {
            return res.status(httpStatus.BAD_REQUEST).json({ message: "Meeting code is required" });
        }

        const meeting = await Meeting.findOne({ meetingCode });
        if (!meeting) {
            return res.status(httpStatus.NOT_FOUND).json({ message: "Meeting not found" });
        }

        return res.status(httpStatus.OK).json({ meeting: formatMeeting(meeting) });
    } catch (e) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: `Something went wrong ${e.message || e}` });
    }
};




// register
const register = async(req,res)=>{
    if (!req.body) {
        return res.status(httpStatus.BAD_REQUEST).json({message:"Request body is missing. Send JSON with name, email, and password."});
    }
    const {name,email,password}=req.body;

    try{
        const existingUser = await User.findOne({email});
        if(existingUser){
            return res.status(httpStatus.FOUND).json({message:"User already exists"})
        }

        const hashedPassword = await bcrypt.hash(password,10);
        const newUser= new User({
            name:name,
            email:email,
            password:hashedPassword,
        })

        await newUser.save();

        res.status(httpStatus.CREATED).json({message:"User regisstred.."})
    }catch(e){
        res.json({message:`Somthing went wrong ${e}`})
    }
}

export { register, login, addToActivity, getAllActivity, meetingExists, meetingDetails };