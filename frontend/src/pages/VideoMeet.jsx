import {
  startTransition,
  useEffect,
  useRef,
  useState,
  useCallback,
  useContext,
} from "react";
import { useNavigate } from "react-router-dom";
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

const NOTIFICATION_SOUND =
  "data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

export default function VideoMeetComponent() {
  const navigate = useNavigate();
  const { addToUserHistory, userData } = useContext(AuthContext);

  // WebRTC refs
  const socketRef = useRef();
  const socketIdRef = useRef();
  const connectionsRef = useRef({});
  const localVideoRef = useRef();
  const videoRef = useRef([]);
  const candidateQueueRef = useRef({});

  // Stream toggles and details state
  const [videoAvailable, setVideoAvailable] = useState(true);
  const [audioAvailable, setAudioAvailable] = useState(true);
  const [video, setVideo] = useState(true);
  const [audio, setAudio] = useState(true);
  const [screen, setScreen] = useState(false);
  const [showModel, setModel] = useState(false); // Controls chat drawer
  const [screenAvailable, setScreenAvailable] = useState(false);
  
  // Chat & room data
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [newMessages, setNewMessages] = useState(0);
  const [videos, setVideos] = useState([]);
  const [joinError, setJoinError] = useState("");
  const [guestName, setGuestName] = useState("");
  const [isJoined, setIsJoined] = useState(false);
  
  // Pre-join & media loading states
  const [checkingMeeting, setCheckingMeeting] = useState(true);
  const [meetingExists, setMeetingExists] = useState(false);
  const [showLocalVideoPlaceholder, setShowLocalVideoPlaceholder] = useState(true);
  const [mediaError, setMediaError] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("connecting"); // "connecting" | "connected" | "disconnected"
  const [meetingMeta, setMeetingMeta] = useState({});
  const [loadingVideos, setLoadingVideos] = useState({}); // socketId -> true while waiting for tracks
  
  const hasStartedRef = useRef(false);
  const reconnectAttemptRef = useRef(0);

  const roomCode = window.location.pathname.split("/").filter(Boolean).pop();
  const displayName = userData?.name || userData?.email || guestName.trim() || "Guest";

  // Black/silent stream generators
  const silence = useCallback(() => {
    const ctx = new AudioContext();
    const oscillator = ctx.createOscillator();
    const dst = oscillator.connect(ctx.createMediaStreamDestination());
    oscillator.start();
    ctx.resume();
    return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false });
  }, []);

  const black = useCallback(({ width = 640, height = 480 } = {}) => {
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    canvas.getContext("2d").fillRect(0, 0, width, height);
    const stream = canvas.captureStream();
    return Object.assign(stream.getVideoTracks()[0], { enabled: true });
  }, []);

  const blackSilence = useCallback(
    (...args) => new MediaStream([black(...args), silence()]),
    [black, silence]
  );

  // Initialize media devices on mount
  useEffect(() => {
    let active = true;

    // 1. Verify that the meeting exists in DB
    if (roomCode) {
      fetch(`${SERVER_URL}/api/v1/users/meeting_exists/${roomCode}`)
        .then((res) => res.json())
        .then((data) => {
          if (active) {
            setCheckingMeeting(false);
            if (data?.exists) {
              setMeetingExists(true);
            } else {
              setMeetingExists(false);
              setJoinError("This meeting code is invalid or does not exist.");
            }
          }
        })
        .catch((err) => {
          console.error("Failed to verify meeting:", err);
          if (active) {
            setCheckingMeeting(false);
            // Fallback: assume true to allow local testing
            setMeetingExists(true);
          }
        });
    }

    // 2. Query devices and get media stream
    const initMedia = async () => {
      try {
        let wantsVideo = true;
        let wantsAudio = true;
        
        if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
          const devices = await navigator.mediaDevices.enumerateDevices();
          wantsVideo = devices.some((d) => d.kind === "videoinput");
          wantsAudio = devices.some((d) => d.kind === "audioinput");
        }

        if (active) {
          setVideoAvailable(wantsVideo);
          setAudioAvailable(wantsAudio);
          setVideo(wantsVideo);
          setAudio(wantsAudio);
          setScreenAvailable(Boolean(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia));
        }

        if (!wantsVideo && !wantsAudio) {
          if (active) {
            setMediaError("No camera or microphone was found on this device.");
            window.localStream = blackSilence();
            if (localVideoRef.current) {
              localVideoRef.current.srcObject = window.localStream;
            }
          }
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: wantsVideo,
          audio: wantsAudio,
        });

        if (active) {
          window.localStream = stream;
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
          }
          setShowLocalVideoPlaceholder(!wantsVideo);
        }
      } catch (err) {
        console.error("Error setting up media preview:", err);
        if (active) {
          setMediaError("Permissions were blocked. Please enable camera/mic access.");
          window.localStream = blackSilence();
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = window.localStream;
          }
        }
      }
    };

    initMedia();

    return () => {
      active = false;
      // Stop all tracks on exit
      if (window.localStream) {
        window.localStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [roomCode, blackSilence]);

  // Sync track mute states whenever UI buttons toggle
  useEffect(() => {
    if (!window.localStream) return;

    // Toggle video track
    const videoTrack = window.localStream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = video && videoAvailable;
    }
    startTransition(() => {
      setShowLocalVideoPlaceholder(!(video && videoAvailable));
    });

    // Toggle audio track
    const audioTrack = window.localStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = audio && audioAvailable;
    }
  }, [video, audio, videoAvailable, audioAvailable]);

  // Fallback track-replacement when stream changes dynamically
  const getUserMediaSuccess = (stream) => {
    try {
      if (window.localStream) {
        window.localStream.getTracks().forEach((track) => track.stop());
      }
    } catch (e) {
      console.log(e);
    }

    window.localStream = stream;
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
    }

    setShowLocalVideoPlaceholder(false);
    setMediaError("");

    // Update tracks in active WebRTC connections
    for (const id in connectionsRef.current) {
      if (id === socketIdRef.current) continue;
      
      const pc = connectionsRef.current[id];
      // Remove old tracks to avoid duplicate/inactive tracks
      pc.getSenders().forEach((sender) => pc.removeTrack(sender));
      // Add new tracks
      if (window.localStream) {
        window.localStream.getTracks().forEach((track) => {
          pc.addTrack(track, window.localStream);
        });
      }
      
      pc.createOffer()
        .then((description) => {
          pc.setLocalDescription(description)
            .then(() => {
              socketRef.current.emit(
                "signal",
                id,
                JSON.stringify({ sdp: pc.localDescription })
              );
            })
            .catch((e) => console.log(e));
        })
        .catch((e) => console.log(e));
    }

    stream.getTracks().forEach((track) => {
      track.onended = () => {
        setVideo(false);
        setAudio(false);
        try {
          window.localStream = blackSilence();
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = window.localStream;
          }
          setShowLocalVideoPlaceholder(true);
        } catch (e) {
          console.log(e);
        }

        for (const id in connectionsRef.current) {
          if (id === socketIdRef.current) continue;
          
          const pc = connectionsRef.current[id];
          pc.getSenders().forEach((sender) => pc.removeTrack(sender));
          if (window.localStream) {
            window.localStream.getTracks().forEach((t) => {
              pc.addTrack(t, window.localStream);
            });
          }
          
          pc.createOffer()
            .then((description) => {
              pc.setLocalDescription(description)
                .then(() => {
                  socketRef.current.emit(
                    "signal",
                    id,
                    JSON.stringify({ sdp: pc.localDescription })
                  );
                })
                .catch((e) => console.log(e));
            })
            .catch((e) => console.log(e));
        }
      };
    });
  };

  const getUserMedia = useCallback(() => {
    if ((video && videoAvailable) || (audio && audioAvailable)) {
      setShowLocalVideoPlaceholder(true);

      navigator.mediaDevices
        .getUserMedia({ video, audio })
        .then(getUserMediaSuccess)
        .catch((e) => {
          console.error("getUserMedia failed:", e);
          setShowLocalVideoPlaceholder(true);
        });
    } else {
      try {
        if (localVideoRef.current && localVideoRef.current.srcObject) {
          localVideoRef.current.srcObject.getTracks().forEach((track) => track.stop());
        }
      } catch {
        // ignore
      }
      setShowLocalVideoPlaceholder(true);
    }
  }, [audio, audioAvailable, video, videoAvailable]);

  // Handle incoming signals from peers
  const gotMessageFromServer = (fromId, message) => {
    const signal = JSON.parse(message);
    const conn = connectionsRef.current[fromId];

    if (fromId !== socketIdRef.current && conn) {
      if (signal.sdp) {
        conn
          .setRemoteDescription(new RTCSessionDescription(signal.sdp))
          .then(() => {
            if (signal.sdp.type === "offer") {
              conn
                .createAnswer()
                .then((description) => {
                  conn
                    .setLocalDescription(description)
                    .then(() => {
                      socketRef.current.emit(
                        "signal",
                        fromId,
                        JSON.stringify({ sdp: conn.localDescription })
                      );
                    })
                    .catch((e) => console.log(e));
                })
                .catch((e) => console.log(e));
            }
            
            // Process any queued ICE candidates now that remote description is set
            if (candidateQueueRef.current[fromId]) {
              candidateQueueRef.current[fromId].forEach((candidate) => {
                conn.addIceCandidate(candidate).catch((e) => console.log("Queued ICE error:", e));
              });
              delete candidateQueueRef.current[fromId];
            }
          })
          .catch((e) => console.log(e));
      }
      if (signal.ice) {
        const candidate = new RTCIceCandidate(signal.ice);
        if (conn.remoteDescription && conn.remoteDescription.type) {
          conn
            .addIceCandidate(candidate)
            .catch((e) => console.log(e));
        } else {
          if (!candidateQueueRef.current[fromId]) {
            candidateQueueRef.current[fromId] = [];
          }
          candidateQueueRef.current[fromId].push(candidate);
        }
      }
    }
  };

  const hasUsableTracks = (stream) => {
    if (!stream) return false;
    const tracks = stream.getTracks ? stream.getTracks() : [];
    return tracks.some((t) => t.readyState !== "ended");
  };

  const playNotificationSound = () => {
    if (showModel) return;
    try {
      const audio = new Audio(NOTIFICATION_SOUND);
      audio.volume = 0.3;
      audio.play().catch(() => {});
    } catch {
      // ignore
    }
  };

  const addMessage = (data, sender, socketIdSender) => {
    setMessages((prev) => [...prev, { sender, data }]);
    if (socketIdSender !== socketIdRef.current) {
      setNewMessages((prev) => (showModel ? 0 : prev + 1));
      if (!showModel) playNotificationSound();
    }
  };

  // Setup sockets and WebRTC connections
  const connectToSocketServer = () => {
    socketRef.current = io.connect(SERVER_URL, {
      secure: false,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });
    
    socketRef.current.on("signal", gotMessageFromServer);
    
    socketRef.current.on("join-denied", () => {
      setJoinError("That meeting does not exist.");
      setIsJoined(false);
    });
    
    socketRef.current.on("connect", () => {
      reconnectAttemptRef.current = 0;
      setConnectionStatus("connected");

      if (!roomCode) {
        setJoinError("Missing meeting code.");
        return;
      }

      socketRef.current.emit("join-call", roomCode);
      socketIdRef.current = socketRef.current.id;
      
      socketRef.current.on("chat-message", addMessage);
      socketRef.current.on("meeting-meta", (payload) => {
        setMeetingMeta((current) => ({ ...current, ...payload }));
      });
      
      socketRef.current.on("user-left", (id) => {
        const peerConnection = connectionsRef.current[id];
        if (peerConnection) {
          peerConnection.close();
          delete connectionsRef.current[id];
        }

        setVideos((videos) => videos.filter((video) => video.socketId !== id));
        setLoadingVideos((prev) => {
          if (!prev[id]) return prev;
          const next = { ...prev };
          delete next[id];
          return next;
        });
      });

      socketRef.current.on("user-joined", (id, clients) => {
        // Only the joiner (the socket whose id matches the join event payload)
        // is responsible for initiating offers. Existing peers just create the
        // connection and wait for the offer — this prevents both sides from
        // trying to negotiate, which previously produced two parallel peer
        // connections per pair and showed the same remote video twice.
        const isNewJoiner = id === socketIdRef.current;

        clients.forEach((socketListId) => {
          if (socketListId === socketIdRef.current) return;
          // Guard against creating a duplicate peer connection if the
          // `user-joined` event fires more than once for the same peer.
          if (connectionsRef.current[socketListId]) return;

          const pc = new RTCPeerConnection(peerConfigConnections);
          connectionsRef.current[socketListId] = pc;

          pc.onicecandidate = (event) => {
            if (event.candidate != null) {
              socketRef.current.emit(
                "signal",
                socketListId,
                JSON.stringify({ ice: event.candidate })
              );
            }
          };

          pc.ontrack = (event) => {
            const stream = event.streams[0] || new MediaStream([event.track]);
            const videoExists = videoRef.current.find(
              (v) => v.socketId === socketListId
            );

            if (!hasUsableTracks(stream)) {
              setLoadingVideos((prev) => ({ ...prev, [socketListId]: true }));
            } else {
              setLoadingVideos((prev) => {
                if (!prev[socketListId]) return prev;
                const next = { ...prev };
                delete next[socketListId];
                return next;
              });
            }

            if (videoExists) {
              setVideos((videos) => {
                const updated = videos.map((v) =>
                  v.socketId === socketListId ? { ...v, stream } : v
                );
                videoRef.current = updated;
                return updated;
              });
            } else {
              const newVideo = {
                socketId: socketListId,
                stream,
                autoplay: true,
                playsinline: true,
              };
              setVideos((videos) => {
                const updated = [...videos, newVideo];
                videoRef.current = updated;
                return updated;
              });
            }

            if (stream && stream.getTracks) {
              stream.getTracks().forEach((track) => {
                if (track.readyState === "live") {
                  setLoadingVideos((prev) => {
                    if (!prev[socketListId]) return prev;
                    const next = { ...prev };
                    delete next[socketListId];
                    return next;
                  });
                } else {
                  const onStart = () => {
                    setLoadingVideos((prev) => {
                      if (!prev[socketListId]) return prev;
                      const next = { ...prev };
                      delete next[socketListId];
                      return next;
                    });
                    track.removeEventListener && track.removeEventListener("unmute", onStart);
                  };
                  track.addEventListener && track.addEventListener("unmute", onStart);
                }
              });
            }
          };

          const localStream = window.localStream || blackSilence();
          if (!window.localStream) {
            window.localStream = localStream;
          }
          localStream.getTracks().forEach((track) => {
            pc.addTrack(track, localStream);
          });
        });

        // Only the new joiner creates offers for its existing peers.
        // Existing peers wait for the offer to arrive via the `signal`
        // channel and respond with an answer.
        if (isNewJoiner) {
          for (const peerId in connectionsRef.current) {
            if (peerId === socketIdRef.current) continue;

            const pc = connectionsRef.current[peerId];

            pc.createOffer()
              .then((description) => {
                pc.setLocalDescription(description)
                  .then(() => {
                    socketRef.current.emit(
                      "signal",
                      peerId,
                      JSON.stringify({ sdp: pc.localDescription })
                    );
                  })
                  .catch((e) => console.log(e));
              })
              .catch((e) => console.log(e));
          }
        }
      });
    });

    socketRef.current.on("disconnect", () => {
      setConnectionStatus("disconnected");
    });

    socketRef.current.on("reconnect_attempt", () => {
      reconnectAttemptRef.current += 1;
      setConnectionStatus("connecting");
    });

    socketRef.current.on("connect_error", (err) => {
      setConnectionStatus("disconnected");
      if (reconnectAttemptRef.current === 0) {
        console.warn("Socket connection error:", err?.message || err);
      }
    });
  };

  useEffect(() => {
    if (!roomCode || !isJoined || hasStartedRef.current) {
      return;
    }

    hasStartedRef.current = true;
    connectToSocketServer();
  }, [roomCode, isJoined]);

  // Click join meeting from Lobby
  const joinMeeting = () => {
    if (!userData?.email && !guestName.trim()) {
      setJoinError("Please enter your name to join as a guest.");
      return;
    }
    setJoinError("");
    setIsJoined(true);
  };

  const handleVideo = () => {
    setVideo((v) => !v);
  };

  const handleAudio = () => {
    setAudio((a) => !a);
  };

  // Screen sharing methods
  const getDisplayMediaSuccess = (stream) => {
    try {
      window.localStream.getTracks().forEach((track) => track.stop());
    } catch (e) {
      console.log(e);
    }

    window.localStream = stream;
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
    }

    for (const id in connectionsRef.current) {
      if (id === socketIdRef.current) continue;

      const pc = connectionsRef.current[id];
      pc.getSenders().forEach((sender) => pc.removeTrack(sender));
      if (window.localStream) {
        window.localStream.getTracks().forEach((track) => {
          pc.addTrack(track, window.localStream);
        });
      }

      pc.createOffer()
        .then((description) => {
          pc.setLocalDescription(description)
            .then(() => {
              socketRef.current.emit(
                "signal",
                id,
                JSON.stringify({ sdp: pc.localDescription })
              );
            })
            .catch((e) => console.log(e));
        })
        .catch((e) => console.log(e));
    }

    stream.getTracks().forEach((track) => {
      track.onended = () => {
        setScreen(false);
        try {
          getUserMedia();
        } catch (e) {
          console.log(e);
        }
      };
    });
  };

  const getDisplayMedia = useCallback(() => {
    if (screen && navigator.mediaDevices.getDisplayMedia) {
      navigator.mediaDevices
        .getDisplayMedia({ video: true, audio: true })
        .then(getDisplayMediaSuccess)
        .catch((e) => {
          console.error("Screen share error:", e);
          setScreen(false);
        });
    }
  }, [screen]);

  useEffect(() => {
    if (screen !== undefined) {
      getDisplayMedia();
    }
  }, [screen, getDisplayMedia]);

  const handleScreen = () => {
    setScreen((s) => !s);
  };

  const sendMessage = () => {
    if (!message.trim() || !socketRef.current) return;
    socketRef.current.emit("chat-message", message, displayName);
    setMessage("");
  };

  // Leaving / hanging up
  const handleEndCall = () => {
    try {
      if (window.localStream) {
        window.localStream.getTracks().forEach((track) => track.stop());
      }
      for (const id in connectionsRef.current) {
        try {
          connectionsRef.current[id].close();
        } catch {
          // ignore
        }
      }
      connectionsRef.current = {};
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    } catch (e) {
      console.log(e);
    }
    
    if (roomCode && displayName !== "Guest") {
      addToUserHistory(roomCode, roomCode);
    }
    navigate("/");
  };

  const toggleChat = () => {
    setModel((m) => {
      const next = !m;
      if (next) setNewMessages(0);
      return next;
    });
  };

  const remoteVideoReady = (socketId) => !loadingVideos[socketId];

  // ==========================================
  // LOBBY (GREEN ROOM) SCREEN RENDER
  // ==========================================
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
          <div className="lobbyBrand">
            <span className="brandMark">
              <VideoCallIcon size={24} />
            </span>
            <span>MeetUp</span>
          </div>
          {userData?.email ? (
            <div className="userPill">
              <span>Signed in as <strong>{userData.email}</strong></span>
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
                  <VideocamOffIcon sx={{ fontSize: 64, color: "rgba(255, 255, 255, 0.4)" }} />
                  <span>Your camera is turned off</span>
                </div>
              ) : (
                <video
                  className="lobby-video"
                  ref={(ref) => {
                    if (ref) {
                      localVideoRef.current = ref;
                      if (window.localStream && ref.srcObject !== window.localStream) {
                        ref.srcObject = window.localStream;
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
                <Tooltip title={audio ? "Mute microphone" : "Unmute microphone"}>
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
                  Meeting Code: <code className="lobbyCodeText">{roomCode}</code>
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
                <p className="errorText">This meeting doesn't exist or has expired.</p>
                <Button variant="outlined" onClick={() => navigate("/")} className="backBtn">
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
          <span className="meetTitle">{meetingMeta?.meeting_title || "Group Call"}</span>
          <span className="divider">|</span>
          <span className="meetCode">{roomCode}</span>
        </div>
        
        <div className="meetTopbarRight">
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
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.href);
                        alert("Meeting link copied to clipboard!");
                      }}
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
                    const ready = remoteVideoReady(video.socketId);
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
                        <div className="tileUserName">
                          Participant ({video.socketId.substring(0, 4)})
                        </div>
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
                      localVideoRef.current = ref;
                      if (window.localStream && ref.srcObject !== window.localStream) {
                        ref.srcObject = window.localStream;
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
                  <p>Messages can only be seen by people in the call and are deleted when the call ends.</p>
                </div>
                <button className="closeChatBtn" onClick={toggleChat}>×</button>
              </div>
              
              <div className="chatingDisplay">
                {messages.length === 0 ? (
                  <div className="emptyChat">
                    <strong>Send a message</strong>
                    <span>Messages sent here are visible to everyone in the room.</span>
                  </div>
                ) : (
                  messages.map((item, idx) => {
                    const isSelf = item.sender === displayName;
                    return (
                      <div className={`chatBubble ${isSelf ? "self" : "other"}`} key={idx}>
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
                  onChange={(e) => setMessage(e.target.value)}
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

            <Tooltip title="Leave call">
              <IconButton
                onClick={handleEndCall}
                className="controlButton leaveCallBtn"
                aria-label="Leave call"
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
