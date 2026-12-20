import { Server } from 'socket.io';
import { callAccess } from './callAccess.js';

// Signalling only: audio/video travel peer-to-peer (WebRTC), never through this server.
// `deps` are injected so the logic can be tested without a database:
//   authenticate(token) -> { _id, name } | null      loadInterview(id) -> interview | null
export function attachCallServer(httpServer, { origin, authenticate, loadInterview }) {
  const io = new Server(httpServer, { cors: { origin, credentials: true }, maxHttpBufferSize: 64 * 1024 });

  io.use(async (socket, next) => {
    try {
      const user = await authenticate(socket.handshake.auth?.token);
      if (!user) return next(new Error('Authentication required'));
      socket.data.user = user;
      next();
    } catch { next(new Error('Authentication required')); }
  });

  io.on('connection', (socket) => {
    socket.on('join', async (payload, ack = () => {}) => {
      try {
        if (socket.data.room) return ack({ ok: false, error: 'Already in a call' });
        const interviewId = String(payload?.interviewId || '');
        const iv = await loadInterview(interviewId);
        const access = callAccess(iv, socket.data.user._id);
        if (!access.ok) return ack({ ok: false, error: access.error });

        const room = `call:${interviewId}`;
        const others = await io.in(room).fetchSockets();
        // same person opened a second tab: the newest tab wins
        for (const o of others) if (String(o.data.user._id) === String(socket.data.user._id)) o.disconnect(true);
        // only the candidate and the interviewer pass callAccess, so a room never holds more than two people

        socket.data.room = room;
        socket.join(room);
        socket.to(room).emit('peer-joined', { name: socket.data.user.name });
        ack({ ok: true, role: access.role, title: iv.title });
      } catch (e) { ack({ ok: false, error: 'Could not join the call' }); }
    });

    // offer / answer / ICE candidate, forwarded untouched to the other person
    socket.on('signal', (data) => {
      if (!socket.data.room || typeof data !== 'object' || data === null || JSON.stringify(data).length > 20000) return;
      socket.to(socket.data.room).emit('signal', data);
    });

    socket.on('chat', (text) => {
      if (!socket.data.room || typeof text !== 'string' || !text.trim()) return;
      socket.to(socket.data.room).emit('chat', { from: socket.data.user.name, text: text.trim().slice(0, 500), at: Date.now() });
    });

    socket.on('disconnect', () => { if (socket.data.room) socket.to(socket.data.room).emit('peer-left'); });
  });
  return io;
}
