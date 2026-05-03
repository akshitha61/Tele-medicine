// ============================================================
// src/pages/VideoConsultPage.js
// Full WebRTC video consultation with Socket.io signaling,
// real-time chat, media controls, and fallback chat mode.
// ============================================================

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io }                     from 'socket.io-client';
import { videoAPI, appointmentsAPI } from '../utils/api';
import { useAuth }                from '../context/AuthContext';
import toast                      from 'react-hot-toast';
import { format }                 from 'date-fns';

const SOCKET_URL   = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';
const ICE_SERVERS  = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' }
];

export default function VideoConsultPage() {
  const { appointmentId } = useParams();
  const { user }          = useAuth();
  const navigate          = useNavigate();

  // Room state
  const [roomInfo,      setRoomInfo]      = useState(null);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState('');
  const [mode,          setMode]          = useState('video'); // 'video' | 'chat'

  // Call state
  const [callStarted,   setCallStarted]   = useState(false);
  const [callDuration,  setCallDuration]  = useState(0);
  const [peerJoined,    setPeerJoined]    = useState(false);
  const [peerName,      setPeerName]      = useState('');
  const [peerVideo,     setPeerVideo]     = useState(true);
  const [peerAudio,     setPeerAudio]     = useState(true);
  const [videoEnabled,  setVideoEnabled]  = useState(true);
  const [audioEnabled,  setAudioEnabled]  = useState(true);
  const [isInitiator,   setIsInitiator]   = useState(false);
  const [connecting,    setConnecting]    = useState(false);

  // Chat state
  const [chatMessages,  setChatMessages]  = useState([]);
  const [chatText,      setChatText]      = useState('');
  const [chatUnread,    setChatUnread]    = useState(0);

  // Refs
  const localVideoRef   = useRef(null);
  const remoteVideoRef  = useRef(null);
  const localStream     = useRef(null);
  const peerConn        = useRef(null);
  const socketRef       = useRef(null);
  const timerRef        = useRef(null);
  const chatEndRef      = useRef(null);
  const makingOffer     = useRef(false);

  // ── Boot: fetch room info then init socket ─────────────────
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [roomRes, apptRes] = await Promise.all([
          videoAPI.getRoomInfo(appointmentId),
          appointmentsAPI.getById(appointmentId)
        ]);
        if (!mounted) return;
        setRoomInfo(roomRes.data.room);
        setChatMessages(apptRes.data.appointment.chatMessages || []);
        initSocket(roomRes.data.room);
      } catch (err) {
        if (mounted) setError(err.response?.data?.message || 'Failed to load room info.');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; cleanup(); };
  }, [appointmentId]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Call timer
  useEffect(() => {
    if (callStarted) {
      timerRef.current = setInterval(() => setCallDuration(d => d + 1), 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [callStarted]);

  // ── Socket.io init ─────────────────────────────────────────
  const initSocket = (room) => {
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[Socket] Connected, joining room:', room.roomId);
      socket.emit('join-room', {
        roomId:   room.roomId,
        userId:   user._id,
        userName: user.name,
        userRole: user.role
      });
    });

    socket.on('room-joined', ({ participantCount, isInitiator: init }) => {
      setIsInitiator(init);
      console.log('[Socket] Room joined, initiator:', init, 'participants:', participantCount);
    });

    socket.on('user-joined', ({ userName, userRole }) => {
      setPeerJoined(true);
      setPeerName(userName);
      toast.success(`${userName} joined the room`);
      setConnecting(false);
    });

    // Incoming offer (we are callee)
    socket.on('offer', async ({ offer, from, fromName }) => {
      setPeerJoined(true);
      setPeerName(fromName || 'Peer');
      if (!peerConn.current) createPeerConnection(room.roomId);
      try {
        const collision = makingOffer.current ||
          (peerConn.current.signalingState !== 'stable');
        if (collision) { console.warn('[WebRTC] Offer collision, ignoring'); return; }
        await peerConn.current.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await peerConn.current.createAnswer();
        await peerConn.current.setLocalDescription(answer);
        socket.emit('answer', { roomId: room.roomId, answer });
      } catch (e) { console.error('[WebRTC] answer error', e); }
    });

    // Incoming answer (we are caller)
    socket.on('answer', async ({ answer }) => {
      try {
        if (peerConn.current?.signalingState === 'have-local-offer') {
          await peerConn.current.setRemoteDescription(new RTCSessionDescription(answer));
        }
      } catch (e) { console.error('[WebRTC] set answer error', e); }
    });

    // ICE candidate from peer
    socket.on('ice-candidate', async ({ candidate }) => {
      try {
        if (peerConn.current && candidate) {
          await peerConn.current.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch (e) { console.error('[WebRTC] ICE error', e); }
    });

    // Real-time chat from peer
    socket.on('chat-message', ({ message, senderName, senderId, timestamp }) => {
      const isMe = senderId === socketRef.current?.id;
      setChatMessages(prev => [...prev, {
        senderName, message, timestamp,
        sender: isMe ? user._id : 'peer'
      }]);
      if (mode !== 'chat' && !isMe) setChatUnread(n => n + 1);
    });

    // Peer media state change
    socket.on('peer-media-state', ({ videoEnabled: v, audioEnabled: a, userName }) => {
      setPeerVideo(v);
      setPeerAudio(a);
    });

    socket.on('call-ended',        ({ by }) => { toast(`${by} ended the call`); handleLeave(false); });
    socket.on('peer-disconnected', ({ userName }) => {
      setPeerJoined(false);
      toast.error(`${userName || 'Peer'} disconnected`);
    });
    socket.on('connect_error',     (e) => console.error('[Socket] Error:', e.message));
  };

  // ── Create RTCPeerConnection ───────────────────────────────
  const createPeerConnection = (roomId) => {
    if (peerConn.current) peerConn.current.close();
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    peerConn.current = pc;

    // Add local tracks
    localStream.current?.getTracks().forEach(t => pc.addTrack(t, localStream.current));

    // Remote stream → video element
    const remoteStream = new MediaStream();
    pc.ontrack = (e) => {
      e.streams[0].getTracks().forEach(t => remoteStream.addTrack(t));
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
    };

    // ICE candidate → relay via socket
    pc.onicecandidate = (e) => {
      if (e.candidate) {
        socketRef.current?.emit('ice-candidate', { roomId, candidate: e.candidate });
      }
    };

    pc.onconnectionstatechange = () => {
      console.log('[WebRTC] Connection state:', pc.connectionState);
      if (pc.connectionState === 'connected') {
        setCallStarted(true);
        setConnecting(false);
        toast.success('Video call connected!');
      }
      if (['disconnected','failed'].includes(pc.connectionState)) {
        toast.error('Connection lost. Reconnecting...');
      }
    };

    pc.onsignalingstatechange = () => {
      console.log('[WebRTC] Signaling state:', pc.signalingState);
    };

    return pc;
  };

  // ── Start local camera/mic + create offer if initiator ────
  const startCall = async () => {
    try {
      setConnecting(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStream.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      const pc = createPeerConnection(roomInfo.roomId);

      if (isInitiator) {
        makingOffer.current = true;
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socketRef.current?.emit('offer', { roomId: roomInfo.roomId, offer });
        makingOffer.current = false;
        toast('Waiting for peer to join...');
      }
    } catch (err) {
      setConnecting(false);
      if (err.name === 'NotAllowedError') {
        toast.error('Camera/microphone permission denied. Please allow access and try again.');
      } else if (err.name === 'NotFoundError') {
        toast.error('No camera or microphone found.');
      } else {
        toast.error('Could not start video: ' + err.message);
      }
    }
  };

  // ── Toggle video track ─────────────────────────────────────
  const toggleVideo = () => {
    const tracks = localStream.current?.getVideoTracks() || [];
    const next = !videoEnabled;
    tracks.forEach(t => (t.enabled = next));
    setVideoEnabled(next);
    socketRef.current?.emit('media-state', {
      roomId: roomInfo?.roomId, videoEnabled: next, audioEnabled
    });
  };

  // ── Toggle audio track ─────────────────────────────────────
  const toggleAudio = () => {
    const tracks = localStream.current?.getAudioTracks() || [];
    const next = !audioEnabled;
    tracks.forEach(t => (t.enabled = next));
    setAudioEnabled(next);
    socketRef.current?.emit('media-state', {
      roomId: roomInfo?.roomId, videoEnabled, audioEnabled: next
    });
  };

  // ── Send socket chat message ───────────────────────────────
  const sendSocketChat = () => {
    if (!chatText.trim()) return;
    socketRef.current?.emit('chat-message', {
      roomId:     roomInfo?.roomId,
      message:    chatText.trim(),
      senderName: user.name,
      timestamp:  new Date().toISOString()
    });
    // Also persist to DB
    appointmentsAPI.sendChat(appointmentId, chatText.trim()).catch(() => {});
    setChatText('');
  };

  // ── Leave / end call ──────────────────────────────────────
  const handleLeave = useCallback(async (notify = true) => {
    if (notify) {
      socketRef.current?.emit('end-call', { roomId: roomInfo?.roomId });
    }
    cleanup();
    try { await appointmentsAPI.updateStatus(appointmentId, 'completed'); } catch {}
    navigate(-1);
  }, [roomInfo, appointmentId, navigate]);

  const cleanup = () => {
    localStream.current?.getTracks().forEach(t => t.stop());
    peerConn.current?.close();
    socketRef.current?.disconnect();
    clearInterval(timerRef.current);
    localStream.current = null;
    peerConn.current    = null;
  };

  const formatDuration = (s) =>
    `${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`;

  const switchToChat = () => {
    setMode('chat');
    setChatUnread(0);
  };

  // ── Loading / Error screens ────────────────────────────────
  if (loading) return (
    <div style={styles.fullScreen}>
      <div style={styles.spinner} />
      <p style={styles.muted}>Connecting to consultation room…</p>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  if (error) return (
    <div style={styles.fullScreen}>
      <div style={{ fontSize: 48 }}>❌</div>
      <p style={{ color: 'white', fontSize: 18, margin: '12px 0' }}>{error}</p>
      <button onClick={() => navigate(-1)} style={styles.btnBlue}>← Go Back</button>
    </div>
  );

  const otherPerson = user.role === 'patient' ? roomInfo?.doctorName : roomInfo?.patientName;

  // ─────────────────────────────────────────────────────────
  return (
    <div style={{ height: '100vh', background: '#0f172a', display: 'flex', flexDirection: 'column', fontFamily: 'Outfit, sans-serif' }}>

      {/* ── Top Bar ── */}
      <div style={{ background: '#1e293b', padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'linear-gradient(135deg,#0a84ff,#00c9b1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: 16 }}>
            {otherPerson?.charAt(0)}
          </div>
          <div>
            <div style={{ color: 'white', fontWeight: 700, fontSize: 15 }}>{otherPerson}</div>
            <div style={{ color: '#64748b', fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              {user.role === 'patient' ? roomInfo?.doctorSpecialization : 'Patient'}
              {callStarted && (
                <span style={{ color: '#22c55e', fontFamily: 'monospace', fontWeight: 700 }}>
                  ● {formatDuration(callDuration)}
                </span>
              )}
              {peerJoined && !callStarted && (
                <span style={{ color: '#f59e0b' }}>● In room</span>
              )}
            </div>
          </div>
        </div>

        {/* Header right */}
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => mode === 'chat' ? setMode('video') : switchToChat()}
            style={{ ...styles.btnGhost, position: 'relative' }}>
            {mode === 'chat' ? '📹 Video' : '💬 Chat'}
            {chatUnread > 0 && mode !== 'chat' && (
              <span style={{ position: 'absolute', top: -4, right: -4, background: '#ef4444', color: 'white', borderRadius: '50%', width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>{chatUnread}</span>
            )}
          </button>
          <button onClick={() => navigate(-1)} style={styles.btnGhost}>← Back</button>
        </div>
      </div>

      {/* ── Body ── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* ── VIDEO PANEL ── */}
        {mode === 'video' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>

            {/* Remote video (full area) */}
            <div style={{ flex: 1, background: '#0f172a', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <video ref={remoteVideoRef} autoPlay playsInline
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: callStarted ? 'block' : 'none' }} />

              {/* Waiting overlay */}
              {!callStarted && (
                <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.5)', padding: 40 }}>
                  <div style={{ fontSize: 72, marginBottom: 16 }}>👤</div>
                  <div style={{ fontSize: 20, color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>
                    {connecting ? 'Connecting…' : peerJoined ? `${peerName} is here` : 'Waiting for peer…'}
                  </div>
                  <div style={{ fontSize: 14, marginTop: 8 }}>
                    {connecting && <div style={{ ...styles.spinner, margin: '16px auto', width: 32, height: 32 }} />}
                  </div>
                </div>
              )}

              {/* Peer name + status overlay */}
              {callStarted && (
                <div style={{ position: 'absolute', top: 16, left: 16, background: 'rgba(0,0,0,0.5)', borderRadius: 8, padding: '6px 12px', color: 'white', fontSize: 13 }}>
                  {otherPerson}
                  {!peerVideo && <span style={{ marginLeft: 8, color: '#fca5a5' }}>📷 Video off</span>}
                  {!peerAudio && <span style={{ marginLeft: 8, color: '#fca5a5' }}>🔇 Muted</span>}
                </div>
              )}

              {/* Room ID badge */}
              <div style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(0,0,0,0.4)', borderRadius: 8, padding: '4px 10px', color: 'rgba(255,255,255,0.4)', fontSize: 11 }}>
                🔐 {roomInfo?.roomId?.substring(0,8)}…
              </div>

              {/* Local video PiP */}
              <div style={{ position: 'absolute', bottom: 110, right: 20, width: 180, height: 120, borderRadius: 12, overflow: 'hidden', border: '2px solid rgba(255,255,255,0.2)', background: '#1e293b' }}>
                <video ref={localVideoRef} autoPlay playsInline muted
                  style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
                {!localStream.current && (
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>
                    Your camera
                  </div>
                )}
                <div style={{ position: 'absolute', bottom: 4, left: 0, right: 0, textAlign: 'center', fontSize: 10, color: 'rgba(255,255,255,0.6)' }}>
                  {user.name}
                </div>
              </div>
            </div>

            {/* Call Controls */}
            <div style={{ background: '#1e293b', padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, borderTop: '1px solid rgba(255,255,255,0.08)', flexShrink: 0 }}>
              {!localStream.current ? (
                <button onClick={startCall} disabled={connecting}
                  style={{ ...styles.btnGreen, fontSize: 16, padding: '14px 36px' }}>
                  {connecting ? '⏳ Connecting…' : '📹 Start Video Call'}
                </button>
              ) : (
                <>
                  <CtrlBtn icon={audioEnabled ? '🎙️' : '🔇'} label={audioEnabled ? 'Mute' : 'Unmute'} active={audioEnabled} onClick={toggleAudio} />
                  <CtrlBtn icon={videoEnabled ? '📹' : '🚫'} label={videoEnabled ? 'Stop Video' : 'Start Video'} active={videoEnabled} onClick={toggleVideo} />
                  <button onClick={() => handleLeave(true)} style={{ ...styles.btnRed, padding: '14px 28px', fontSize: 15, gap: 8 }}>
                    📵 End Call
                  </button>
                  <button onClick={switchToChat} style={{ ...styles.btnGhost, position: 'relative' }}>
                    💬 Chat{chatUnread > 0 ? ` (${chatUnread})` : ''}
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* ── CHAT PANEL ── */}
        {mode === 'chat' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#1e293b' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)', flexShrink: 0 }}>
              <div style={{ color: 'white', fontWeight: 700, fontSize: 16 }}>💬 Consultation Chat</div>
              <div style={{ color: '#64748b', fontSize: 12 }}>with {otherPerson}</div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {chatMessages.length === 0 && (
                <div style={{ textAlign: 'center', color: '#475569', padding: '60px 20px' }}>
                  <div style={{ fontSize: 40, marginBottom: 8 }}>💬</div>
                  Start the conversation
                </div>
              )}
              {chatMessages.map((m, i) => {
                const isMe = m.senderName === user.name || (m.sender && m.sender.toString() === (user._id || user.id)?.toString());
                return (
                  <div key={i} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                    <div style={{ maxWidth: '70%', padding: '10px 14px', borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px', background: isMe ? '#0a84ff' : '#334155', color: 'white' }}>
                      {!isMe && <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 700, marginBottom: 3 }}>{m.senderName}</div>}
                      <div style={{ fontSize: 14, lineHeight: 1.5 }}>{m.message}</div>
                      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)', marginTop: 3, textAlign: 'right' }}>
                        {m.timestamp ? format(new Date(m.timestamp), 'HH:mm') : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            <div style={{ padding: '12px 20px', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', gap: 10, flexShrink: 0 }}>
              <input
                value={chatText} onChange={e => setChatText(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && sendSocketChat()}
                placeholder="Type a message…"
                style={{ flex: 1, padding: '10px 14px', background: '#334155', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: 'white', fontFamily: 'Outfit,sans-serif', fontSize: 14, outline: 'none' }}
              />
              <button onClick={sendSocketChat} style={{ ...styles.btnBlue, padding: '10px 18px' }}>Send</button>
            </div>
          </div>
        )}

        {/* ── SIDE INFO PANEL (video mode only) ── */}
        {mode === 'video' && (
          <div style={{ width: 256, background: '#1e293b', borderLeft: '1px solid rgba(255,255,255,0.08)', padding: '20px 16px', overflowY: 'auto', flexShrink: 0 }}>
            <div style={{ color: '#94a3b8', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 16 }}>Session</div>
            <InfoRow label="Date"    value={roomInfo?.date ? format(new Date(roomInfo.date), 'MMM dd, yyyy') : '—'} />
            <InfoRow label="Time"    value={roomInfo?.timeSlot || '—'} />
            <InfoRow label={user.role === 'patient' ? 'Doctor' : 'Patient'} value={otherPerson} />
            {user.role === 'patient' && <InfoRow label="Specialization" value={roomInfo?.doctorSpecialization} />}
            {callStarted && <InfoRow label="Duration" value={formatDuration(callDuration)} highlight />}
            <InfoRow label="Status"  value={callStarted ? 'In Call' : peerJoined ? 'Peer Ready' : 'Waiting'} />
            <InfoRow label="Room"    value={`${roomInfo?.roomId?.substring(0,8)}…`} />

            <div style={{ marginTop: 20, padding: 12, background: 'rgba(255,255,255,0.04)', borderRadius: 10, color: '#64748b', fontSize: 12, lineHeight: 1.8 }}>
              <div style={{ color: '#94a3b8', fontWeight: 700, marginBottom: 6 }}>TIPS</div>
              • Good lighting improves quality<br />
              • Use headphones for clear audio<br />
              • Stay in a quiet environment<br />
              • Keep your camera at eye level
            </div>

            {peerJoined && !callStarted && (
              <button onClick={startCall} disabled={connecting}
                style={{ ...styles.btnGreen, width: '100%', marginTop: 16, justifyContent: 'center' }}>
                {connecting ? 'Connecting…' : '📹 Join Call'}
              </button>
            )}
          </div>
        )}
      </div>

      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────

function CtrlBtn({ icon, label, active, onClick }) {
  return (
    <button onClick={onClick} style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
      padding: '10px 18px', borderRadius: 12, border: 'none',
      background: active ? 'rgba(255,255,255,0.1)' : 'rgba(239,68,68,0.15)',
      color: active ? 'white' : '#fca5a5',
      cursor: 'pointer', fontFamily: 'Outfit,sans-serif', transition: 'all 0.2s'
    }}>
      <span style={{ fontSize: 20 }}>{icon}</span>
      <span style={{ fontSize: 11, fontWeight: 600 }}>{label}</span>
    </button>
  );
}

function InfoRow({ label, value, highlight }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ color: '#475569', fontSize: 10, fontWeight: 700, textTransform: 'uppercase' }}>{label}</div>
      <div style={{ color: highlight ? '#22c55e' : 'white', fontSize: 13, fontWeight: 600, marginTop: 2 }}>{value || '—'}</div>
    </div>
  );
}

// ── Styles ──────────────────────────────────────────────────
const styles = {
  fullScreen: { height: '100vh', background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16, fontFamily: 'Outfit,sans-serif' },
  spinner:    { width: 44, height: 44, border: '3px solid rgba(255,255,255,0.15)', borderTopColor: '#0a84ff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' },
  muted:      { color: 'rgba(255,255,255,0.5)', fontSize: 15 },
  btnBlue:    { display: 'flex', alignItems: 'center', gap: 6, padding: '10px 20px', background: '#0a84ff', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontFamily: 'Outfit,sans-serif', fontWeight: 600, fontSize: 14 },
  btnGreen:   { display: 'flex', alignItems: 'center', gap: 8, padding: '12px 24px', background: '#22c55e', color: 'white', border: 'none', borderRadius: 12, cursor: 'pointer', fontFamily: 'Outfit,sans-serif', fontWeight: 700, fontSize: 15 },
  btnRed:     { display: 'flex', alignItems: 'center', background: '#ef4444', color: 'white', border: 'none', borderRadius: 12, cursor: 'pointer', fontFamily: 'Outfit,sans-serif', fontWeight: 700 },
  btnGhost:   { display: 'flex', alignItems: 'center', gap: 6, padding: '10px 16px', background: 'rgba(255,255,255,0.08)', color: 'white', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, cursor: 'pointer', fontFamily: 'Outfit,sans-serif', fontWeight: 600, fontSize: 13, position: 'relative' }
};
