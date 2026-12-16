// Socket messages for Liar's Dice and the chat room. Shared by the API and the frontend.

import { isFace, type Bid, type DiceGameView } from './liars-dice.js';

export type Empty = Record<string, never>;

export type ClientMessage =
  | { type: 'auth'; payload: { ticket: string } }
  | { type: 'join'; payload: { code: string } }
  | { type: 'start'; payload: Empty }
  | { type: 'bid'; payload: Bid }
  | { type: 'challenge'; payload: Empty }
  | { type: 'leave'; payload: Empty }
  // Spectators: no ticket needed. Gets the room with every hand hidden.
  | { type: 'watch'; payload: { code: string } }
  // The /chat room (needs a ticket).
  | { type: 'chat_join'; payload: Empty }
  | { type: 'chat_send'; payload: { text: string } };

export type RoomStatus = 'waiting' | 'playing' | 'finished';

export interface Member {
  id: number;
  name: string;
  connected: boolean;
  // server time (ms), only while disconnected
  forfeitAt: number | null;
}

export interface RoomView {
  code: string;
  status: RoomStatus;
  members: Member[];
  // null for a spectator
  you: number | null;
  game: DiceGameView | null;
  // server time (ms)
  nextRoundAt: number | null;
  // lets the client correct for its own clock
  serverTime: number;
}

export type ErrorCode =
  | 'unauthorized'
  | 'bad_message'
  | 'not_found'
  | 'room_started'
  | 'room_full'
  | 'not_in_room'
  | 'too_few_players'
  | 'illegal_move'
  | 'rate_limited';

export interface ChatMessage {
  id: number;
  userId: number;
  username: string;
  text: string;
  // ISO timestamp
  sentAt: string;
}

export const CHAT_MAX_LENGTH = 500;
// how many old messages someone gets when they open /chat
export const CHAT_HISTORY_LIMIT = 50;

export type ServerMessage =
  | { type: 'ready'; payload: { userId: number; username: string } }
  | { type: 'room'; payload: RoomView }
  | { type: 'error'; payload: { code: ErrorCode; message: string } }
  | { type: 'chat_history'; payload: { messages: ChatMessage[] } }
  | { type: 'chat_message'; payload: ChatMessage };

export type ClientMessageType = ClientMessage['type'];
export type ServerMessageType = ServerMessage['type'];

export type MessageOf<M extends { type: string }, T extends M['type']> = Extract<M, { type: T }>;

export const ROOM_CODE_LENGTH = 6;
// no 0/O or 1/I
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function isRoomCode(value: string): boolean {
  return new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`).test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Mapped over every message type, so a new message without a parser won't compile.
type ClientParsers = {
  [T in ClientMessageType]: (payload: unknown) => MessageOf<ClientMessage, T> | null;
};

const clientParsers: ClientParsers = {
  auth: (payload) =>
    isRecord(payload) && typeof payload.ticket === 'string' && payload.ticket.length < 1000
      ? { type: 'auth', payload: { ticket: payload.ticket } }
      : null,
  join: (payload) =>
    isRecord(payload) && typeof payload.code === 'string' && isRoomCode(payload.code.toUpperCase())
      ? { type: 'join', payload: { code: payload.code.toUpperCase() } }
      : null,
  start: () => ({ type: 'start', payload: {} }),
  bid: (payload) =>
    isRecord(payload) && typeof payload.quantity === 'number' && isFace(payload.face)
      ? { type: 'bid', payload: { quantity: payload.quantity, face: payload.face } }
      : null,
  challenge: () => ({ type: 'challenge', payload: {} }),
  leave: () => ({ type: 'leave', payload: {} }),
  watch: (payload) =>
    isRecord(payload) && typeof payload.code === 'string' && isRoomCode(payload.code.toUpperCase())
      ? { type: 'watch', payload: { code: payload.code.toUpperCase() } }
      : null,
  chat_join: () => ({ type: 'chat_join', payload: {} }),
  chat_send: (payload) => {
    if (!isRecord(payload) || typeof payload.text !== 'string') return null;
    const text = payload.text.trim();
    return text.length > 0 && text.length <= CHAT_MAX_LENGTH ? { type: 'chat_send', payload: { text } } : null;
  }
};

function isClientType(type: string): type is ClientMessageType {
  return Object.hasOwn(clientParsers, type);
}

// Runtime check for incoming messages. Returns null for anything malformed.
export function parseClientMessage(raw: unknown): ClientMessage | null {
  if (!isRecord(raw) || typeof raw.type !== 'string' || !isClientType(raw.type)) return null;
  return clientParsers[raw.type](raw.payload);
}

const serverTypes: { [T in ServerMessageType]: true } = {
  ready: true,
  room: true,
  error: true,
  chat_history: true,
  chat_message: true
};

// Only checks the type; payloads come from our own server.
export function parseServerMessage(raw: unknown): ServerMessage | null {
  if (!isRecord(raw) || typeof raw.type !== 'string' || !Object.hasOwn(serverTypes, raw.type)) {
    return null;
  }
  if (!isRecord(raw.payload)) return null;
  return raw as ServerMessage;
}
