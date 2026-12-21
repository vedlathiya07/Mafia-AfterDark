/**
 * Mafia: After Dark - Voice Service
 * WebRTC-based voice chat with permission management using react-native-webrtc
 */

import {
  mediaDevices,
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
  MediaStream,
  MediaStreamTrack,
  registerGlobals,
} from 'react-native-webrtc';
import { Platform, NativeModules, AppState } from 'react-native';
import { EventEmitter } from './SimpleEventEmitter';
import { socketService } from './socketService';
import { permissionService, PermissionStatus } from './permissionService';
import { VoicePermissions, ClientToServerEvents, ServerToClientEvents } from '@mafia-after-dark/shared';

// Register WebRTC globals
registerGlobals();

// Type definition for MediaTrackConstraints (simplified for audio-only use)
type MediaTrackConstraints = {
  echoCancellation?: boolean;
  noiseSuppression?: boolean;
  autoGainControl?: boolean;
  sampleRate?: number;
  channelCount?: number;
};

type RTCIceServerConfig = {
  urls: string | string[];
  username?: string;
  credential?: string;
};

type RTCConfiguration = {
  iceServers: RTCIceServerConfig[];
  iceTransportPolicy?: 'relay' | 'all';
  bundlePolicy?: 'balanced' | 'max-compat' | 'max-bundle';
  rtcpMuxPolicy?: 'negotiate' | 'require';
  peerIdentity?: string;
  certificates?: any[];
};

const DEFAULT_ICE_SERVERS: RTCIceServerConfig[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
];

// Use react-native-webrtc's MediaTrackConstraints for audio
const AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
  sampleRate: 48000,
  channelCount: 1,
};

// Voice signaling event types (matching server)
interface VoiceOfferData {
  fromId: string;
  offer: any; // RTCSessionDescription
}

interface VoiceAnswerData {
  fromId: string;
  answer: any; // RTCSessionDescription
}

interface VoiceIceCandidateData {
  fromId: string;
  candidate: any; // RTCIceCandidate
}

interface VoiceUserJoinedData {
  userId: string;
  stream: any; // NativeMediaStream from server
}

interface VoiceUserLeftData {
  userId: string;
}

interface VoiceUserSpeakingData {
  userId: string;
  speaking: boolean;
}

interface VoicePermissionChangedData {
  permissions: VoicePermissions;
}

class VoiceService extends EventEmitter {
  private localStream: MediaStream | null = null;
  private peerConnections: Map<string, RTCPeerConnection> = new Map();
  private muted = true;
  private transmitAllowed = true;
  private connected = false;
  private roomId: string | null = null;
  private currentPermissions: VoicePermissions = {
    lobby: 'public',
    roleReveal: 'restricted',
    night: 'mafia-only',
    morning: 'moderator',
    discussion: 'living-public',
    voting: 'configured',
    spectator: 'separate',
    results: 'public',
  };
  private speaking = false;
  private animationFrame: number | null = null;
  private speakingDetectionInterval: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    super();
    this.setMaxListeners(50);
    this.setupSocketListeners();
  }

  // ============================================
  // INITIALIZATION
  // ============================================

  async initialize(requestPermission: boolean = true): Promise<void> {
    try {
      const status = requestPermission
        ? await permissionService.requestMicrophonePermission()
        : await permissionService.checkMicrophonePermission();
      if (status !== 'granted') {
        const err = new Error(
          status === 'blocked' ? 'Microphone permission blocked' : 'Microphone permission denied'
        );
        (err as any).permissionStatus = status;
        throw err;
      }

      if (!this.localStream) {
        this.localStream = await mediaDevices.getUserMedia({
          audio: AUDIO_CONSTRAINTS as any,
          video: false,
        });
        // Always start muted until explicitly unmuted
        this.localStream.getAudioTracks().forEach((track) => {
          track.enabled = false;
        });
        this.setupAudioAnalysis();
      }

      this.emit('initialized', { stream: this.localStream });
    } catch (error) {
      this.emit('error', { message: 'Failed to initialize voice', error });
      throw error;
    }
  }

  async checkMicrophonePermission(): Promise<PermissionStatus> {
    return permissionService.checkMicrophonePermission();
  }

  async requestMicrophonePermission(): Promise<PermissionStatus> {
    return permissionService.requestMicrophonePermission();
  }

  private async attachLocalTrackToPeers(): Promise<void> {
    if (!this.localStream) return;
    const tracks = this.localStream.getTracks();
    for (const [userId, pc] of this.peerConnections.entries()) {
      const existingSenders = pc.getSenders?.() || [];
      let added = false;
      for (const track of tracks) {
        const alreadyAttached = existingSenders.some(
          (s: any) => s.track && s.track.id === track.id
        );
        if (!alreadyAttached) {
          pc.addTrack(track, this.localStream);
          added = true;
        }
      }
      if (added && pc.signalingState === 'stable') {
        try {
          const offer = await pc.createOffer({ offerToReceiveAudio: true });
          await pc.setLocalDescription(offer);
          (socketService.emitToServer as (event: string, data: any) => void)('voice:offer', {
            toId: userId,
            offer: pc.localDescription,
          });
        } catch {
          // Ignore renegotiation race; peer offer/answer will sync
        }
      }
    }
  }

  private setupAudioAnalysis(): void {
    if (!this.localStream) return;

    try {
      // Use WebRTC getStats for voice activity detection
      this.startSpeakingDetection();
    } catch (error) {
      console.warn('Audio analysis setup failed:', error);
    }
  }

  private startSpeakingDetection(): void {
    // Use WebRTC getStats for voice activity detection instead of AudioContext
    // This works natively in react-native-webrtc
    const SPEAKING_THRESHOLD = -50; // dB threshold
    let wasSpeaking = false;

    const detect = async () => {
      if (!this.localStream || this.muted) {
        if (wasSpeaking) {
          wasSpeaking = false;
          this.setSpeaking(false);
          socketService.setSpeaking(false);
        }
        this.speakingDetectionInterval = setTimeout(detect, 100);
        return;
      }

      try {
        // Get audio track
        const audioTracks = this.localStream.getAudioTracks();
        if (audioTracks.length === 0) {
          this.speakingDetectionInterval = setTimeout(detect, 100);
          return;
        }

        // Check if any peer connection has meaningful audio output
        let hasAudio = false;
        for (const [_, pc] of this.peerConnections) {
          if (pc.connectionState === 'connected') {
            try {
              const stats = await pc.getStats();
              stats.forEach((report: any) => {
                if (report.type === 'inbound-rtp' && report.kind === 'audio') {
                  // Check audio level from stats
                  const audioLevel = report.audioLevel;
                  if (audioLevel !== undefined && audioLevel > 0.01) {
                    hasAudio = true;
                  }
                }
              });
            } catch {
              // Ignore stats errors
            }
          }
        }

        // Also check local audio track enabled state
        const localAudioEnabled = audioTracks.some(track => track.enabled);

        const isSpeaking = localAudioEnabled && !this.muted;

        if (isSpeaking !== wasSpeaking) {
          wasSpeaking = isSpeaking;
          this.setSpeaking(isSpeaking);
          socketService.setSpeaking(isSpeaking);
        }
      } catch (error) {
        console.warn('Speaking detection error:', error);
      }

      this.speakingDetectionInterval = setTimeout(detect, 100);
    };

    detect();
  }

  // ============================================
  // PEER CONNECTION MANAGEMENT
  // ============================================

  private createPeerConnection(userId: string): RTCPeerConnection {
    const existing = this.peerConnections.get(userId);
    if (existing) {
      const state = existing.connectionState;
      if (state !== 'closed' && state !== 'failed') {
        return existing;
      }
      try {
        existing.close();
      } catch {
        // Ignore
      }
      this.peerConnections.delete(userId);
    }

    const config: RTCConfiguration = {
      iceServers: DEFAULT_ICE_SERVERS,
    };

    const pc = new RTCPeerConnection(config);

    // Add local tracks if already acquired
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        pc.addTrack(track, this.localStream!);
      });
    }

    // Handle ICE candidates (server expects toId)
    pc.onicecandidate = (event: any) => {
      if (event.candidate) {
        (socketService.emitToServer as (event: string, data: any) => void)('voice:ice-candidate', {
          toId: userId,
          candidate: event.candidate,
        });
      }
    };

    // Handle connection state
    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      this.emit('peer:connection-state', { userId, state });
      if (state === 'connected') {
        this.emit('peer:connected', { userId });
      } else if (state === 'disconnected' || state === 'failed') {
        this.emit('peer:disconnected', { userId });
        this.removePeerConnection(userId);
      }
    };

    // Handle remote track
    pc.ontrack = (event: any) => {
      const [remoteStream] = event.streams;
      this.emit('peer:track', { userId, stream: remoteStream });
    };

    this.peerConnections.set(userId, pc);
    return pc;
  }

  private removePeerConnection(userId: string): void {
    const pc = this.peerConnections.get(userId);
    if (pc) {
      pc.close();
      this.peerConnections.delete(userId);
    }
  }

  async createOffer(userId: string): Promise<void> {
    const pc = this.createPeerConnection(userId);
    const offer = await pc.createOffer({ offerToReceiveAudio: true });
    await pc.setLocalDescription(offer);
    (socketService.emitToServer as (event: string, data: any) => void)('voice:offer', { toId: userId, offer: pc.localDescription });
  }

  async handleOffer(userId: string, offer: any): Promise<void> {
    const pc = this.createPeerConnection(userId);
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    (socketService.emitToServer as (event: string, data: any) => void)('voice:answer', { toId: userId, answer: pc.localDescription });
  }

  async handleAnswer(userId: string, answer: any): Promise<void> {
    const pc = this.peerConnections.get(userId);
    if (pc) {
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
    }
  }

  async handleIceCandidate(userId: string, candidate: any): Promise<void> {
    const pc = this.peerConnections.get(userId);
    if (pc) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    }
  }

  // ============================================
  // VOICE ROOM MANAGEMENT
  // ============================================

  async joinVoiceRoom(roomId: string): Promise<void> {
    const { useGameStore } = require('../store/gameStore');
    const store = useGameStore.getState();

    this.roomId = roomId;
    store.setVoiceConnectionState('connecting');

    try {
      // Never prompt for microphone permission at room entry; only pre-acquire if already granted
      const micStatus = await permissionService.checkMicrophonePermission();
      if (micStatus === 'granted' && !this.localStream) {
        const initPromise = this.initialize(false);
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Voice initialization timed out')), 8000)
        );
        await Promise.race([initPromise, timeoutPromise]);
      }

      try {
        NativeModules?.AudioModule?.setVoiceCommunicationMode?.(true);
      } catch {
        // Ignore in tests
      }

      // Start initially muted per product rules
      this.setMuted(true);
      this.connected = true;
      socketService.joinVoice(roomId);
      store.setVoiceConnectionState('connected');
      this.emit('room:joined', { roomId });
    } catch {
      // Still join signaling room in receive-only mode so player can hear peers
      this.setMuted(true);
      this.connected = true;
      socketService.joinVoice(roomId);
      store.setVoiceConnectionState('connected');
      this.emit('room:joined', { roomId });
    }
  }

  leaveVoiceRoom(): void {
    this.connected = false;
    this.roomId = null;

    try {
      const { useGameStore } = require('../store/gameStore');
      useGameStore.getState().setVoiceConnectionState('idle');
    } catch {
      // Ignore in isolated unit tests
    }

    try {
      NativeModules?.AudioModule?.setVoiceCommunicationMode?.(false);
    } catch {
      // Ignore in tests
    }

    // Stop speaking detection
    if (this.speakingDetectionInterval) {
      clearTimeout(this.speakingDetectionInterval);
      this.speakingDetectionInterval = null;
    }

    // Release microphone hardware resource when leaving room
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track.stop());
      this.localStream = null;
    }

    // Close all peer connections
    for (const [, pc] of this.peerConnections) {
      pc.close();
    }
    this.peerConnections.clear();

    socketService.leaveVoice();
    this.emit('room:left');
  }

  // ============================================
  // MICROPHONE CONTROL
  // ============================================

  setMuted(muted: boolean): void {
    this.muted = muted;
    const effectiveEnabled = this.transmitAllowed && !muted;
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach(track => {
        track.enabled = effectiveEnabled;
      });
    }
    for (const pc of this.peerConnections.values()) {
      for (const sender of pc.getSenders?.() || []) {
        if (sender.track && sender.track.kind === 'audio') {
          sender.track.enabled = effectiveEnabled;
        }
      }
    }
    socketService.setMuted(muted);
    this.emit('muted-changed', { muted });
  }

  async toggleMuteWithPermission(): Promise<{ muted: boolean; permissionStatus: PermissionStatus }> {
    if (!this.muted) {
      this.setMuted(true);
      return { muted: true, permissionStatus: await permissionService.checkMicrophonePermission() };
    }

    const status = await permissionService.requestMicrophonePermission();
    if (status !== 'granted') {
      this.setMuted(true);
      try {
        const { useGameStore } = require('../store/gameStore');
        useGameStore.getState().setVoiceConnectionState('permission-required');
      } catch {
        // Ignore in tests
      }
      this.emit('permission-denied', { status });
      return { muted: true, permissionStatus: status };
    }

    if (!this.localStream) {
      await this.initialize(false);
      await this.attachLocalTrackToPeers();
    }

    try {
      const { useGameStore } = require('../store/gameStore');
      useGameStore.getState().setVoiceConnectionState('connected');
    } catch {
      // Ignore in tests
    }

    this.setMuted(false);
    return { muted: false, permissionStatus: 'granted' };
  }

  toggleMute(): boolean {
    if (this.muted) {
      this.toggleMuteWithPermission().catch(() => {});
      return this.muted;
    }
    this.setMuted(true);
    return true;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private setSpeaking(speaking: boolean): void {
    if (this.speaking !== speaking) {
      this.speaking = speaking;
      this.emit('speaking-changed', { speaking });
    }
  }

  isSpeaking(): boolean {
    return this.speaking;
  }

  // ============================================
  // PERMISSION MANAGEMENT
  // ============================================

  setPermissions(permissions: VoicePermissions): void {
    this.currentPermissions = permissions;
    this.emit('permissions-changed', { permissions });
  }

  /**
   * Enforce voice permissions directly on WebRTC media tracks and peer senders/receivers
   */
  enforceMediaPermissions(
    phase: string,
    player: { alive: boolean; faction?: string } | null
  ): boolean {
    const phaseKeyMap: Record<string, keyof VoicePermissions> = {
      lobby: 'lobby',
      'role-assignment': 'roleReveal',
      'role-reveal': 'roleReveal',
      night: 'night',
      dawn: 'morning',
      morning: 'morning',
      discussion: 'discussion',
      voting: 'voting',
      revoting: 'voting',
      elimination: 'morning',
      'win-evaluation': 'morning',
      results: 'results',
      rematch: 'results',
    };

    const mappedKey = phaseKeyMap[phase] || 'roleReveal';
    const allowed = this.canSpeak(mappedKey, player);
    this.transmitAllowed = allowed;

    const effectiveEnabled = allowed && !this.muted;
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((track) => {
        track.enabled = effectiveEnabled;
      });
    }

    const silentPhase = mappedKey === 'roleReveal' || mappedKey === 'morning';
    for (const pc of this.peerConnections.values()) {
      for (const sender of pc.getSenders?.() || []) {
        if (sender.track && sender.track.kind === 'audio') {
          sender.track.enabled = effectiveEnabled;
        }
      }
      for (const receiver of pc.getReceivers?.() || []) {
        if (receiver.track && receiver.track.kind === 'audio') {
          receiver.track.enabled = !silentPhase;
        }
      }
    }

    return allowed;
  }

  getPermissions(): VoicePermissions {
    return this.currentPermissions;
  }

  canSpeak(phase: string, player: any): boolean {
    const permission = this.currentPermissions[phase as keyof VoicePermissions];
    if (!permission) return false;

    switch (permission) {
      case 'public':
        return true;
      case 'restricted':
        return false;
      case 'mafia-only':
        return player?.faction === 'mafia' && player?.alive;
      case 'moderator':
        return false; // Only moderator speaks
      case 'living-public':
        return player?.alive;
      case 'configured':
        return true; // Based on room settings
      case 'separate':
        return player?.spectatorLevel === 'full';
      default:
        return false;
    }
  }

  canHear(phase: string, player: any, speaker: any): boolean {
    // Similar logic for hearing permissions
    return this.canSpeak(phase, speaker);
  }

  // ============================================
  // SOCKET EVENT HANDLERS
  // ============================================

  private setupSocketListeners(): void {
    // Server-to-client events (ServerToClientEvents)
    socketService.on('voice:user-joined', (data: { userId: string; stream: any }) => {
      this.createOffer(data.userId);
      this.emit('user:joined', { userId: data.userId, stream: data.stream });
    });

    socketService.on('voice:user-left', (data: VoiceUserLeftData) => {
      this.removePeerConnection(data.userId);
      this.emit('user:left', data);
    });

    socketService.on('voice:user-speaking', (data: VoiceUserSpeakingData) => {
      this.emit('user:speaking', data);
    });

    socketService.on('voice:permission-changed', (data: VoicePermissionChangedData) => {
      this.setPermissions(data.permissions);
    });

    socketService.on('voice:offer', async (data: VoiceOfferData) => {
      await this.handleOffer(data.fromId, data.offer);
    });

    socketService.on('voice:answer', async (data: VoiceAnswerData) => {
      await this.handleAnswer(data.fromId, data.answer);
    });

    socketService.on('voice:ice-candidate', async (data: VoiceIceCandidateData) => {
      await this.handleIceCandidate(data.fromId, data.candidate);
    });
  }

  // ============================================
  // AUDIO OUTPUT ROUTING
  // ============================================

  async setSpeakerphoneOn(on: boolean): Promise<void> {
    // react-native-webrtc doesn't expose setSpeakerphoneOn directly
    // This would require a native module or react-native-incall-manager
    if (Platform.OS === 'android') {
      try {
        // Use react-native-incall-manager or similar for audio routing
        // For now, log the intent
        console.log('Speakerphone request:', on);
      } catch (error) {
        console.warn('Failed to set speakerphone:', error);
      }
    }
  }

  async setAudioOutputDevice(deviceId: string): Promise<void> {
    // For Bluetooth/headphone routing - requires native module
    if (Platform.OS === 'android') {
      try {
        console.log('Audio output device request:', deviceId);
      } catch (error) {
        console.warn('Failed to select audio output:', error);
      }
    }
  }

  // ============================================
  // CLEANUP
  // ============================================

  destroy(): void {
    if (this.speakingDetectionInterval) {
      clearTimeout(this.speakingDetectionInterval);
      this.speakingDetectionInterval = null;
    }
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
    }
    for (const [_, pc] of this.peerConnections) {
      pc.close();
    }
    this.peerConnections.clear();
    this.removeAllListeners();
  }

  // ============================================
  // GETTERS
  // ============================================

  getLocalStream(): MediaStream | null {
    return this.localStream;
  }

  getPeerConnections(): Map<string, RTCPeerConnection> {
    return this.peerConnections;
  }

  isConnected(): boolean {
    return this.connected;
  }

  getRoomId(): string | null {
    return this.roomId;
  }
}

// Singleton instance
export const voiceService = new VoiceService();

// React hook for using voice service
export function useVoiceService() {
  return voiceService;
}

// Initialize voice service
export async function initializeVoice(): Promise<void> {
  try {
    await voiceService.initialize();
  } catch (error) {
    console.warn('Voice initialization failed:', error);
  }
}