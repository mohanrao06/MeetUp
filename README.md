# 🎥 MeetUp - Premium Video Conferencing Platform

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=FFD627)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Socket.io](https://img.shields.io/badge/Socket.io-010101?style=for-the-badge&logo=socketdotio&logoColor=white)](https://socket.io/)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)

MeetUp is a state-of-the-art, secure, and premium video calling application styled like **Google Meet** and **Zoom**. Built with React, Node.js, Socket.io, and WebRTC, it enables users to host high-quality meetings, toggle screen sharing, chat in real-time, and manage their meeting history.

---

## 🎥 Video Demonstration

> [!NOTE]
> *This section is reserved for your project video. You can embed your recorded file below.*

<!-- PLACEHOLDER FOR VIDEO DEMO - UNCOMMENT AND EDIT PATH LATER -->
<!-- <video src="path/to/your/demo_recording.mp4" controls width="100%"></video> -->

https://github.com/mohanrao06/MeetUp/assets/demo_placeholder.mp4 *(Video recording illustrating the green room lobby setup, local video floating bottom-left, responsive participant grids, and real-time chat updates to be uploaded here).*

---

## ✨ Features

### 🟢 1. Green Room Lobby (Lobby Setup)
- **Live Stream Preview:** Adjust camera feeds and check microphone activity in real-time before clicking "Join".
- **Instant Mute Toggles:** Microphones and cameras can be toggled on/off directly from the preview card.
- **Meeting Code Check:** Automatic client-side validation check query against the database to confirm room existence before joining.
- **Guest Access:** Prompts unauthenticated users to enter their preferred name to join without requiring registration.

### 👥 2. Immersive Meeting Rooms
- **Dark Theme Mode:** Immersive low-glare dark layout (`#090d16`) optimized for screen sharing and long sessions.
- **Floating Self Video:** Your video feed sits at the bottom-left corner with modern rounded borders and shadow styling.
- **Dynamic Peer Grid:** Remote participant video feeds scale up and align dynamically based on the number of users present in the call.
- **Glassmorphic controls:** Floating toolbar at the bottom center with controls for Mic, Camera, Screensharing, Chat, and Call End.

### 💬 3. Real-Time Chat System
- **In-Call Messaging:** Send instant text messages to all participants in the room.
- **Badge Indicators:** Unread message counts are calculated and highlighted on the chat icon.
- **Notification Sound:** Clean sound notification alerts users when messages arrive while the chat sidebar is closed.
- **Self vs. Peer Separation:** Messages from you and others are styled distinctively in chat bubbles.

### 🔐 4. Authentication & Dashboard
- **Login/Registration:** Clean flows for starting meetings, generating URLs, and tracking history.
- **Meeting Dashboard:** Start fresh rooms, join by typing codes, and view stats like "meetings hosted" and "total hours".
- **Room History:** View a list of your previously hosted/joined meetings, complete with dates, codes, and participant details.

---

## 🛠️ Tech Stack & Architecture

### Frontend
- **Framework:** React + Vite
- **Styling:** CSS3 variables, Tailwind CSS, Material UI (MUI Icons)
- **Networking:** Socket.io-client (signaling), Axios (HTTP API Client)

### Backend
- **Server:** Node.js, Express
- **Signaling Channel:** Socket.io (handling room membership, SDP, and ICE candidates)
- **Database:** MongoDB Atlas + Mongoose ORM
- **Security:** Bcrypt (password hashing), Mongoose unique indexes

---

## 🚀 Installation & Local Run

### Prerequisites
- Node.js installed (v16+)
- A MongoDB cluster URL (Atlas or local instance)

### 1. Clone & Set Up Backend
Navigate to the `backend` folder:
```bash
cd backend
npm install
```
Create a `.env` file inside the `backend` folder and add your MongoDB database string:
```env
PORT=3000
MONGODB_URI=your_mongodb_connection_string
```
Start the backend server in development mode:
```bash
npm run dev
```

### 2. Set Up Frontend
Navigate to the `frontend` folder:
```bash
cd ../frontend
npm install
```
Start the frontend development server:
```bash
npm run dev
```
Open your browser to `http://localhost:5173`.

---

## 📁 Repository Structure
```text
MeetUp/
├── backend/            # Express Server & Socket.io Signaler
│   ├── src/
│   │   ├── controllers/ # SocketManager & UserController
│   │   ├── models/      # Mongoose schemas (User, Meeting)
│   │   ├── routes/      # User history & meeting existence endpoints
│   │   └── app.js       # Express server initialization
│   └── .env             # Secrets (Ignored by git)
│
├── frontend/           # React + Vite Client
│   ├── src/
│   │   ├── components/  # Navbars, sections, and structural layouts
│   │   ├── contexts/    # AuthContext managing user sessions
│   │   ├── pages/       # VideoMeet, Dashboard, Auth & Landing views
│   │   └── styles/      # VideoMeet.css overrides
│   └── vite.config.js
│
└── .gitignore          # Root-level ignore mapping
```
