import { io } from 'socket.io-client';
import { SERVER_URL } from '../services/api';

// 1-to-1 WebRTC call. Audio and video go directly between the two browsers; the server only passes
// the connection messages (offer, answer, ICE candidates) and chat.
// The person who is already in the room creates the offer when the other one arrives.
export class CallClient {
  constructor({ getToken, interviewId, iceServers, localStream, onRemoteStream, onStatus, onChat, onError }) {
    Object.assign(this, { interviewId, iceServers, localStream, onRemoteStream, onStatus, onChat, onError });
    this.pc = null; this.pendingIce = [];
    this.socket = io(SERVER_URL || '/', { auth: (cb) => cb({ token: getToken() }), reconnectionDelay: 1000 });
    const s = this.socket;
    s.on('connect', () => { this.failures = 0; this.onError(''); this.join(); });
    this.failures = 0;
    s.on('connect_error', (e) => {
      this.onStatus('connecting');
      if (/Authentication/.test(e.message)) this.onError('Your session expired. Reload the page and sign in again.');
      else if (++this.failures >= 3) this.onError(`Cannot reach the call server (${e.message}). Make sure the API server is running with the latest server.js (it must start the call server), then reload.`);
    });
    s.on('disconnect', () => this.onStatus('connecting'));
    s.on('peer-joined', () => this.offerToPeer());
    s.on('peer-left', () => { this.closePc(); this.onStatus('waiting'); });
    s.on('signal', (d) => this.onSignal(d).catch(() => this.onError('Could not set up the video connection.')));
    s.on('chat', (m) => this.onChat(m));
  }

  join() {
    this.socket.emit('join', { interviewId: this.interviewId }, (res) => {
      if (!res?.ok) { this.onError(res?.error || 'Could not join the call'); this.socket.disconnect(); return; }
      this.onStatus('waiting');
    });
  }

  createPc() {
    this.closePc();
    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    this.pc = pc;
    const remote = new MediaStream();
    pc.ontrack = (e) => { remote.addTrack(e.track); this.onRemoteStream(remote); };
    pc.onicecandidate = (e) => { if (e.candidate) this.socket.emit('signal', { candidate: e.candidate.toJSON() }); };
    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (st === 'connected') this.onStatus('connected');
      else if (st === 'disconnected') this.onStatus('reconnecting');
      else if (st === 'failed') { this.onStatus('failed'); }
    };
    if (this.localStream) this.localStream.getTracks().forEach((t) => pc.addTrack(t, this.localStream));
    else { pc.addTransceiver('audio', { direction: 'recvonly' }); pc.addTransceiver('video', { direction: 'recvonly' }); }
    return pc;
  }

  async offerToPeer() {
    const pc = this.createPc();
    this.onStatus('connecting');
    await pc.setLocalDescription(await pc.createOffer());
    this.socket.emit('signal', { description: pc.localDescription.toJSON() });
  }

  async onSignal(d) {
    if (d.description) {
      const pc = d.description.type === 'offer' ? this.createPc() : this.pc;
      if (!pc) return;
      if (d.description.type === 'offer') this.onStatus('connecting');
      await pc.setRemoteDescription(d.description);
      for (const c of this.pendingIce.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      if (d.description.type === 'offer') {
        await pc.setLocalDescription(await pc.createAnswer());
        this.socket.emit('signal', { description: pc.localDescription.toJSON() });
      }
    } else if (d.candidate) {
      if (this.pc?.remoteDescription) await this.pc.addIceCandidate(d.candidate).catch(() => {});
      else this.pendingIce.push(d.candidate);
    }
  }

  sendChat(text) { this.socket.emit('chat', text); }

  closePc() { if (this.pc) { this.pc.onconnectionstatechange = null; this.pc.close(); this.pc = null; } this.pendingIce = []; }

  close() { this.closePc(); this.socket.disconnect(); }
}
