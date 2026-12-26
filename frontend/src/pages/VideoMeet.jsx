import { useEffect, useRef, useState, useContext } from "react";
import { Smile, Users } from "lucide-react";
import { preferences } from "../services/preferences";
import Dialog from "@mui/material/Dialog";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import io from "socket.io-client";
import "../styles/VideoMeet.css";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";
import CallEndIcon from "@mui/icons-material/CallEnd";
import MicIcon from "@mui/icons-material/Mic";
import MicOffIcon from "@mui/icons-material/MicOff";
import ScreenShareIcon from "@mui/icons-material/ScreenShare";
import StopScreenShareIcon from "@mui/icons-material/StopScreenShare";
import Badge from "@mui/material/Badge";
import ChatIcon from "@mui/icons-material/Chat";
import SignalCellularAltIcon from "@mui/icons-material/SignalCellularAlt";
import SignalCellularConnectedNoInternet0BarIcon from "@mui/icons-material/SignalCellularConnectedNoInternet0Bar";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import VideoCallIcon from "@mui/icons-material/VideoCall";
import { AuthContext } from "../contexts/AuthContext";

const SERVER_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";
const peerConfigConnections = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

import {
  meetingExists as checkRoom,
  saveMeetingToHistory,
  endMeeting,
} from "../services/meetingApi";

export default function VideoMeetComponent() {
  const url = location.pathname.split("/")[1];
  return <Call key={url} roomCode={url} />;
}

function Call({ roomCode }) {
  const [prefs] = useState(preferences);
  const [picker, setPicker] = useState(false);
  const [reactions, setReactions] = useState([]);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [ending, setEnding] = useState(false);
  const [ended, setEnded] = useState(false);
  const { user: userData, token } = useContext(AuthContext);
  const socketRef = useRef(null);
  const peers = useRef(new Map());
  const devices = useRef({});
  const [preview, setPreview] = useState(null);
  const [video, setVideo] = useState(false);
  const [audio, setAudio] = useState(false);
  const [screen, setScreen] = useState(false);
  const [showModel, setModel] = useState(false);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [newMessages, setNewMessages] = useState(0);
  const [videos, setVideos] = useState([]);
  const [joinError, setJoinError] = useState("");
  const [guestName, setGuestName] = useState("");
  const [displayName, setName] = useState("");
  const isJoined = Boolean(displayName);
  const [verificationFailed, setVerificationFailed] = useState(false);
  const [checkingMeeting, setCheckingMeeting] = useState(true);
  const [meetingExists, setMeetingExists] = useState(false);
  const [mediaError, setMediaError] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("connecting");
  const [meetingMeta, setMeetingMeta] = useState({});
  const screenAvailable = Boolean(navigator.mediaDevices?.getDisplayMedia);
  const showLocalVideoPlaceholder = !screen && !video;
  const [copyStatus, setCopyStatus] = useState("");
  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopyStatus("Meeting link copied to clipboard!");
    } catch {
      setCopyStatus(location.href);
    }
  }
  const chatOpen = useRef(false);

  useEffect(() => {
    let active = true;
    const current = {};
    devices.current = current;
    async function init() {
      try {
        const exists = await checkRoom(roomCode);
        if (!active) return;
        setMeetingExists(exists);
        if (!exists) return;
      } catch {
        if (active) setVerificationFailed(true);
        return;
      } finally {
        if (active) setCheckingMeeting(false);
      }
      try {
        const stream = await navigator.mediaDevices
          .getUserMedia({ video: true, audio: true })
          .catch(async () => {
            const partial = await Promise.allSettled(
              ["video", "audio"].map((kind) =>
                navigator.mediaDevices.getUserMedia({ [kind]: true }),
              ),
            );
            return new MediaStream(
              partial.flatMap((result) => result.value?.getTracks() || []),
            );
          });
        if (!active || current.closed) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        current.video = stream.getVideoTracks()[0];
        current.audio = stream.getAudioTracks()[0];
        if (current.video) current.video.enabled = prefs.camera;
        if (current.audio) current.audio.enabled = prefs.mic;
        setPreview(stream);
        setVideo(Boolean(current.video?.enabled));
        setAudio(Boolean(current.audio?.enabled));
        if (!current.video || !current.audio)
          setMediaError(
            "Camera or microphone unavailable. You can still join.",
          );
        for (const peer of peers.current.values()) {
          for (const track of stream.getTracks())
            peer[track.kind]
              ?.replaceTrack(track)
              .catch(() => setMediaError("Unable to send media."));
        }
      } catch {
        if (active)
          setMediaError(
            "Camera and microphone unavailable. You can still join.",
          );
      }
    }
    init();
    return () => {
      active = false;
      current.closed = true;
      for (const track of [current.screen, current.audio, current.video])
        track?.stop();
    };
  }, [roomCode, prefs]);

  useEffect(() => {
    if (!displayName) return;
    const socket = io(SERVER_URL);
    socketRef.current = socket;
    const connections = peers.current;
    const publish = () => setVideos([...connections.values()]);
    const reset = () => {
      connections.forEach((peer) => peer.pc.close());
      connections.clear();
    };
    socket.on("connect", () => {
      setMessages([]);
      setNewMessages(0);
      socket.emit("join-call", roomCode, displayName, token);
    });
    socket.on("connect_error", () => setConnectionStatus("disconnected"));
    socket.on("disconnect", () => {
      reset();
      publish();
      setConnectionStatus("disconnected");
    });
    const timers = new Set();
    socket.on("reaction", ({ emoji, name }) => {
      if (!prefs.reactions) return;
      const reaction = { emoji, name, id: crypto.randomUUID() };
      setReactions((items) => [...items.slice(-3), reaction]);
      const timer = setTimeout(() => {
        timers.delete(timer);
        setReactions((items) => items.filter((item) => item !== reaction));
      }, 3200);
      timers.add(timer);
    });
    socket.on("meeting-ended", () => {
      devices.current.closed = true;
      setEnded(true);
      setName("");
      reset();
      for (const track of [
        devices.current.video,
        devices.current.audio,
        devices.current.screen,
      ])
        track?.stop();
    });
    socket.on("join-denied", () => {
      setMeetingExists(false);
      devices.current.closed = true;
      for (const track of [
        devices.current.video,
        devices.current.audio,
        devices.current.screen,
      ])
        track?.stop();
      setJoinError("That meeting does not exist.");
      setName("");
    });
    socket.on("meeting-meta", (meta) => {
      setConnectionStatus("connected");
      setMeetingMeta(meta);
      if (token)
        saveMeetingToHistory(token, roomCode).catch(() =>
          setMediaError("Unable to save meeting history."),
        );
    });
    socket.on("chat-message", (data, sender, id) => {
      setMessages((prev) => [
        ...prev,
        { data, sender, self: id === socket.id },
      ]);
      if (id !== socket.id && !chatOpen.current) setNewMessages((n) => n + 1);
    });
    socket.on("user-left", (id) => {
      connections.get(id)?.pc.close();
      connections.delete(id);
      publish();
    });
    const signal = (id, payload) =>
      socket.emit("signal", id, JSON.stringify(payload));
    const failed = () =>
      setMediaError("Media connection failed. Please rejoin.");
    socket.on("user-joined", (joined, ids, names) => {
      for (const id of ids) {
        if (id === socket.id || connections.has(id)) continue;
        const pc = new RTCPeerConnection(peerConfigConnections);
        // Allocate one tile per socket. Both incoming tracks share its stream.
        const peer = {
          pc,
          socketId: id,
          name: names[id],
          stream: new MediaStream(),
          queue: [],
        };
        connections.set(id, peer);
        pc.ontrack = ({ track }) => {
          if (connections.get(id) !== peer) return;
          peer.stream.addTrack(track);
          publish();
        };
        pc.onicecandidate = ({ candidate }) => {
          if (candidate && connections.get(id) === peer)
            signal(id, { ice: candidate });
        };
        pc.onconnectionstatechange = () => {
          if (pc.connectionState === "failed") failed();
        };
        const local = devices.current;
        if (joined === socket.id)
          for (const kind of ["audio", "video"]) {
            const source = (kind === "video" && local.screen) || local[kind];
            peer[kind] = pc.addTransceiver(source || kind, {
              direction: "sendrecv",
            }).sender;
          }
        if (joined === socket.id)
          pc.setLocalDescription()
            .then(() => {
              if (connections.get(id) === peer)
                signal(id, { sdp: pc.localDescription });
            })
            .catch(failed);
      }
      publish();
    });
    socket.on("signal", async (id, message) => {
      const peer = connections.get(id);
      if (!peer) return;
      const { pc, queue } = peer;
      try {
        const { ice, sdp } = JSON.parse(message);
        if (ice) {
          if (pc.remoteDescription) await pc.addIceCandidate(ice);
          else if (queue.length < 100) queue.push(ice);
        }
        if (sdp) {
          await pc.setRemoteDescription(sdp);
          if (sdp.type === "offer") {
            for (const transceiver of pc.getTransceivers()) {
              const kind = transceiver.receiver.track.kind;
              transceiver.direction = "sendrecv";
              peer[kind] = transceiver.sender;
              const local = devices.current;
              await transceiver.sender.replaceTrack(
                (kind === "video" && local.screen) || local[kind] || null,
              );
            }
            await pc.setLocalDescription();
            signal(id, { sdp: pc.localDescription });
          }
          for (const candidate of queue.splice(0))
            await pc.addIceCandidate(candidate);
        }
      } catch {
        if (connections.get(id) === peer) failed();
      }
    });
    return () => {
      timers.forEach(clearTimeout);
      socket.removeAllListeners();
      socket.disconnect();
      reset();
    };
  }, [displayName, roomCode, token, prefs]);

  function joinMeeting() {
    const name = userData?.name || userData?.email || guestName.trim();
    if (!name)
      return setJoinError("Please enter your name to join as a guest.");
    setJoinError("");
    setName(name);
  }
  function toggle(kind, set) {
    const track = devices.current[kind];
    if (!track)
      return setMediaError("Enable device access and reload to retry.");
    track.enabled = !track.enabled;
    set(track.enabled);
  }
  const handleAudio = () => toggle("audio", setAudio);
  const handleVideo = () => toggle("video", setVideo);
  async function handleScreen() {
    const local = devices.current;
    function replace(track) {
      local.screen = track;
      const next = track || local.video;
      setPreview(next ? new MediaStream([next]) : null);
      setScreen(Boolean(track));
      peers.current.forEach((peer) =>
        peer.video
          ?.replaceTrack(next || null)
          .catch(() => setMediaError("Cannot switch video.")),
      );
    }
    if (local.screen) {
      local.screen.stop();
      replace(null);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
      });
      const track = stream.getVideoTracks()[0];
      if (local.closed || local.screen) {
        track.stop();
        return;
      }
      track.onended = () => {
        if (local.screen === track) replace(null);
      };
      replace(track);
    } catch {
      setMediaError("Screen sharing did not start.");
    }
  }
  function sendMessage() {
    if (!message.trim() || !socketRef.current?.connected) return;
    socketRef.current.emit("chat-message", message);
    setMessage("");
  }
  const handleEndCall = () =>
    meetingMeta.host ? setConfirmEnd(true) : location.replace("/");
  async function finish() {
    setEnding(true);
    try {
      await endMeeting(token, roomCode);
      location.replace("/home");
    } catch {
      setEnding(false);
      setConfirmEnd(false);
      setMediaError("Could not end the meeting. Please try again.");
    }
  }
  function toggleChat() {
    chatOpen.current = !showModel;
    setModel(!showModel);
    setNewMessages(0);
  }

  // ==========================================
  // LOBBY (GREEN ROOM) SCREEN RENDER
  // ==========================================
  if (ended)
    return (
      <main className="preferences">
        <section className="card">
          <h1>Meeting ended</h1>
          <p>The host closed this room. This invite is no longer active.</p>
          <a className="btn" href="/">
            Back to Home
          </a>
        </section>
      </main>
    );
  if (!isJoined) {
    return (
      <div className="lobbyPage">
        {joinError && <div className="joinErrorBanner">{joinError}</div>}
        {mediaError && (
          <div className="mediaErrorBanner" role="alert">
            <span>{mediaError}</span>
            <button
              type="button"
              className="mediaErrorDismiss"
              onClick={() => setMediaError("")}
            >
              ×
            </button>
          </div>
        )}

        <div className="lobbyHeader">
          <a className="lobbyBrand" href="/">
            <span className="brandMark">
              <VideoCallIcon size={24} />
            </span>
            <span>MeetUp</span>
          </a>
          {userData?.email ? (
            <div className="userPill">
              <span>
                Signed in as <strong>{userData.email}</strong>
              </span>
            </div>
          ) : (
            <div className="userPill">
              <span>Joining as Guest</span>
            </div>
          )}
        </div>

        <div className="lobbyContent">
          {/* Left Column: Video Preview */}
          <div className="lobbyPreviewWrapper">
            <div className="lobbyVideoContainer">
              {showLocalVideoPlaceholder ? (
                <div className="lobbyVideoPlaceholder">
                  <VideocamOffIcon
                    sx={{ fontSize: 64, color: "rgba(255, 255, 255, 0.4)" }}
                  />
                  <span>Your camera is turned off</span>
                </div>
              ) : (
                <video
                  className="lobby-video"
                  ref={(ref) => {
                    if (ref) {
                      if (preview && ref.srcObject !== preview) {
                        ref.srcObject = preview;
                      }
                    }
                  }}
                  autoPlay
                  muted
                  playsInline
                ></video>
              )}

              {/* Floating controls on video preview */}
              <div className="lobbyPreviewControls">
                <Tooltip
                  title={audio ? "Mute microphone" : "Unmute microphone"}
                >
                  <IconButton
                    onClick={handleAudio}
                    className={`lobbyPreviewButton ${!audio ? "muted" : ""}`}
                    aria-label={audio ? "Mute microphone" : "Unmute microphone"}
                  >
                    {audio ? <MicIcon /> : <MicOffIcon />}
                  </IconButton>
                </Tooltip>
                <Tooltip title={video ? "Turn camera off" : "Turn camera on"}>
                  <IconButton
                    onClick={handleVideo}
                    className={`lobbyPreviewButton ${!video ? "muted" : ""}`}
                    aria-label={video ? "Turn camera off" : "Turn camera on"}
                  >
                    {video ? <VideocamIcon /> : <VideocamOffIcon />}
                  </IconButton>
                </Tooltip>
              </div>
            </div>

            <div className="lobbyMediaStatus">
              {audio ? (
                <span className="statusOk">Microphone is active</span>
              ) : (
                <span className="statusMuted">Microphone is muted</span>
              )}
            </div>
          </div>

          {/* Right Column: Join Details & Actions */}
          <div className="lobbyJoinCard">
            <h2>Ready to join?</h2>
            {checkingMeeting ? (
              <div className="checkingSpinnerContainer">
                <span className="connectionSpinner" />
                <p>Verifying meeting code status...</p>
              </div>
            ) : meetingExists ? (
              <>
                <p className="meetingDetailsText">
                  Meeting Code:{" "}
                  <code className="lobbyCodeText">{roomCode}</code>
                </p>

                {/* Guest Name input if user is not signed in */}
                {!userData?.email && (
                  <div className="lobbyNameField">
                    <p className="nameFieldLabel">Enter your name to join:</p>
                    <TextField
                      label="Your name"
                      variant="outlined"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="e.g. John Doe"
                      fullWidth
                      error={!!joinError && !guestName.trim()}
                      autoComplete="off"
                    />
                  </div>
                )}

                <div className="lobbyActionButtons">
                  <Button
                    variant="contained"
                    size="large"
                    onClick={joinMeeting}
                    className="joinButton"
                  >
                    {userData?.email ? "Join meeting" : "Join as guest"}
                  </Button>
                </div>
              </>
            ) : (
              <div className="meetingInvalidState">
                <p className="errorText">
                  {verificationFailed
                    ? "Cannot verify this meeting. Please reload to retry."
                    : "This meeting doesn't exist or has expired."}
                </p>
                <Button
                  variant="outlined"
                  onClick={() => location.replace("/")}
                  className="backBtn"
                >
                  Back to home
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // ACTIVE CALL SCREEN RENDER
  // ==========================================
  return (
    <div className="meetPage callActive">
      {joinError && <div className="joinErrorBanner">{joinError}</div>}
      {mediaError && (
        <div className="mediaErrorBanner" role="alert">
          <span>{mediaError}</span>
          <button
            type="button"
            className="mediaErrorDismiss"
            onClick={() => setMediaError("")}
          >
            ×
          </button>
        </div>
      )}

      {/* Top bar with meeting title, code, and status */}
      <div className="meetTopbar">
        <div className="meetTopbarLeft">
          <span className="meetTitle">
            {meetingMeta?.meeting_title || "Group Call"}
          </span>
          <span className="divider">|</span>
          <span className="meetCode">
            {meetingMeta.host ? "Host" : "Participant"}
          </span>
        </div>

        <div className="meetTopbarRight">
          <span className="peopleCount" title="People in this call">
            <Users size={16} />
            {videos.length + 1}
          </span>
          <IconButton
            aria-label="Copy meeting link"
            onClick={copyInvite}
            sx={{ color: "white" }}
          >
            <ContentCopyIcon fontSize="small" />
          </IconButton>
          {copyStatus && (
            <button className="copyNotice" onClick={() => setCopyStatus("")}>
              {copyStatus} ×
            </button>
          )}
          <div className={`connectionPill connection-${connectionStatus}`}>
            {connectionStatus === "connected" ? (
              <>
                <SignalCellularAltIcon fontSize="small" />
                <span>Connected</span>
              </>
            ) : connectionStatus === "connecting" ? (
              <>
                <span className="connectionSpinner" />
                <span>Connecting…</span>
              </>
            ) : (
              <>
                <SignalCellularConnectedNoInternet0BarIcon fontSize="small" />
                <span>Reconnecting…</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="meetVideoContainer">
        <div className={`meetBody ${showModel ? "chatOpen" : "chatClosed"}`}>
          <section className="meetStage">
            <div className="conference-view">
              {videos.length === 0 ? (
                <div className="conferenceEmpty">
                  <div className="emptyGraphic">
                    <VideoCallIcon className="emptyIcon" />
                  </div>
                  <strong>Waiting for others to join</strong>
                  <p>Invite others by sharing this room code:</p>
                  <div className="codeShareContainer">
                    <code className="conferenceCode">{roomCode}</code>
                    <IconButton
                      onClick={copyInvite}
                      aria-label="Copy invite"
                      className="copyLinkBtn"
                      title="Copy link"
                    >
                      <ContentCopyIcon fontSize="small" />
                    </IconButton>
                  </div>
                </div>
              ) : (
                <div className={`videoGrid participants-${videos.length}`}>
                  {videos.map((video) => {
                    const ready = video.stream.getTracks().length > 0;
                    return (
                      <div key={video.socketId} className="remoteTile">
                        {!ready && (
                          <div className="remoteTileLoading">
                            <span className="connectionSpinner" />
                            <span>Connecting video…</span>
                          </div>
                        )}
                        <video
                          data-socket={video.socketId}
                          ref={(ref) => {
                            if (ref && video.stream) {
                              if (ref.srcObject !== video.stream) {
                                ref.srcObject = video.stream;
                              }
                            }
                          }}
                          autoPlay
                          playsInline
                        ></video>
                        <div className="tileUserName">{video.name}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Local Video floating bottom-left */}
            <div className="userVideoWrapper">
              {showLocalVideoPlaceholder ? (
                <div className="userVideoPlaceholder">
                  <VideocamOffIcon fontSize="medium" />
                  <span>You (Camera Off)</span>
                </div>
              ) : (
                <video
                  className="user-video"
                  ref={(ref) => {
                    if (ref) {
                      if (preview && ref.srcObject !== preview) {
                        ref.srcObject = preview;
                      }
                    }
                  }}
                  autoPlay
                  muted
                  playsInline
                ></video>
              )}
              <div className="localTileName">You</div>
            </div>
          </section>

          {/* Right Sidebar: Chat */}
          <aside className={`chatRoom ${showModel ? "open" : "closed"}`}>
            <div className="chatContainer">
              <div className="chatHeader">
                <div>
                  <h2>In-call messages</h2>
                  <p>
                    Messages can only be seen by people in the call and are
                    deleted when the call ends.
                  </p>
                </div>
                <button
                  aria-label="Close chat"
                  className="closeChatBtn"
                  onClick={toggleChat}
                >
                  ×
                </button>
              </div>

              <div className="chatingDisplay">
                {messages.length === 0 ? (
                  <div className="emptyChat">
                    <strong>Send a message</strong>
                    <span>
                      Messages sent here are visible to everyone in the room.
                    </span>
                  </div>
                ) : (
                  messages.map((item, idx) => {
                    const isSelf = item.self;
                    return (
                      <div
                        className={`chatBubble ${isSelf ? "self" : "other"}`}
                        key={idx}
                      >
                        <div className="bubbleMeta">{item.sender}</div>
                        <div className="bubbleText">{item.data}</div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="chatingArea">
                <input
                  type="text"
                  placeholder="Send a message to everyone"
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  className="chatInput"
                />
                <button className="chatSendBtn" onClick={sendMessage}>
                  Send
                </button>
              </div>
            </div>
          </aside>
        </div>

        {/* Bottom Control Bar */}
        <div className="reactionFeed" aria-live="polite">
          {reactions.map((r) => (
            <div key={r.id}>
              <span>{r.emoji}</span> {r.name}
            </div>
          ))}
        </div>
        <Dialog
          open={confirmEnd}
          onClose={() => setConfirmEnd(false)}
          aria-labelledby="endTitle"
        >
          <div className="endPrompt">
            <h2 id="endTitle">End meeting for everyone?</h2>
            <p>
              Everyone will leave the call and this invite will expire
              permanently.
            </p>
            <button disabled={ending} onClick={finish}>
              End for everyone
            </button>
            <button disabled={ending} onClick={() => setConfirmEnd(false)}>
              Cancel
            </button>
          </div>
        </Dialog>
        <div className="btn-container">
          <div className="controlBar" role="toolbar" aria-label="Call controls">
            <Tooltip title={video ? "Turn camera off" : "Turn camera on"}>
              <IconButton
                onClick={handleVideo}
                className={`controlButton ${!video ? "active-off" : ""}`}
                aria-label={video ? "Turn camera off" : "Turn camera on"}
                aria-pressed={video}
              >
                {video ? <VideocamIcon /> : <VideocamOffIcon />}
              </IconButton>
            </Tooltip>

            <Tooltip title={audio ? "Mute microphone" : "Unmute microphone"}>
              <IconButton
                onClick={handleAudio}
                className={`controlButton ${!audio ? "active-off" : ""}`}
                aria-label={audio ? "Mute microphone" : "Unmute microphone"}
                aria-pressed={audio}
              >
                {audio ? <MicIcon /> : <MicOffIcon />}
              </IconButton>
            </Tooltip>

            {screenAvailable && (
              <Tooltip title={screen ? "Stop sharing screen" : "Share screen"}>
                <IconButton
                  onClick={handleScreen}
                  className={`controlButton ${screen ? "active-on" : ""}`}
                  aria-label={screen ? "Stop sharing screen" : "Share screen"}
                  aria-pressed={screen}
                >
                  {screen ? <StopScreenShareIcon /> : <ScreenShareIcon />}
                </IconButton>
              </Tooltip>
            )}

            <div className="reactionAnchor">
              {picker && (
                <div className="reactionPicker">
                  {["👍", "❤️", "😂", "👏", "🎉", "🤔"].map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => {
                        socketRef.current?.emit("reaction", emoji);
                        setPicker(false);
                      }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
              <IconButton
                aria-label="Reactions"
                aria-expanded={picker}
                className="controlButton"
                onClick={() => setPicker(!picker)}
              >
                <Smile />
              </IconButton>
            </div>
            <Tooltip title="Chat">
              <Badge
                badgeContent={newMessages}
                max={999}
                color="error"
                overlap="circular"
              >
                <IconButton
                  onClick={toggleChat}
                  className={`controlButton ${showModel ? "active-on" : ""} ${newMessages > 0 ? "controlAttention" : ""}`}
                  aria-label="Toggle chat sidebar"
                  aria-pressed={showModel}
                >
                  <ChatIcon />
                </IconButton>
              </Badge>
            </Tooltip>

            <Tooltip title={meetingMeta.host ? "End meeting" : "Leave call"}>
              <IconButton
                onClick={handleEndCall}
                className="controlButton leaveCallBtn"
                aria-label={meetingMeta.host ? "End meeting" : "Leave call"}
              >
                <CallEndIcon />
              </IconButton>
            </Tooltip>
          </div>
        </div>
      </div>
    </div>
  );
}
