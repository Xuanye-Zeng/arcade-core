import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAT_MAX_LENGTH, isRoomCode, parseClientMessage, parseServerMessage } from '../src/index.js';

test('well-formed client messages come back with only the expected fields', () => {
  assert.deepEqual(parseClientMessage({ type: 'auth', payload: { ticket: 'abc', extra: 1 } }), {
    type: 'auth',
    payload: { ticket: 'abc' }
  });
  assert.deepEqual(parseClientMessage({ type: 'join', payload: { code: 'k7qx2m' } }), {
    type: 'join',
    payload: { code: 'K7QX2M' }
  });
  assert.deepEqual(parseClientMessage({ type: 'bid', payload: { quantity: 3, face: 5, won: true } }), {
    type: 'bid',
    payload: { quantity: 3, face: 5 }
  });
  assert.deepEqual(parseClientMessage({ type: 'challenge', payload: { iWon: true } }), {
    type: 'challenge',
    payload: {}
  });
});

test('anything else is rejected', () => {
  const bad: unknown[] = [
    null,
    'bid',
    [],
    { type: 'win', payload: {} },
    { type: 'toString', payload: {} },
    { type: 'bid', payload: { quantity: 3, face: 7 } },
    { type: 'bid', payload: { quantity: '3', face: 5 } },
    { type: 'bid' },
    { type: 'join', payload: { code: 'OOOOOO' } },
    { type: 'auth', payload: { ticket: 42 } }
  ];
  for (const message of bad) {
    assert.equal(parseClientMessage(message), null, JSON.stringify(message));
  }
});

test('room codes skip the letters that look like numbers', () => {
  assert.equal(isRoomCode('K7QX2M'), true);
  assert.equal(isRoomCode('K7QX2'), false);
  assert.equal(isRoomCode('K0QX2M'), false);
  assert.equal(isRoomCode('k7qx2m'), false);
});

test('the browser ignores server messages it does not know', () => {
  assert.equal(parseServerMessage({ type: 'room', payload: { code: 'K7QX2M' } })?.type, 'room');
  assert.equal(parseServerMessage({ type: 'confetti', payload: {} }), null);
  assert.equal(parseServerMessage({ type: 'room' }), null);
});

test('spectators watch a room by code, no ticket in the message', () => {
  assert.deepEqual(parseClientMessage({ type: 'watch', payload: { code: 'k7qx2m' } }), {
    type: 'watch',
    payload: { code: 'K7QX2M' }
  });
  assert.equal(parseClientMessage({ type: 'watch', payload: { code: 'nope' } }), null);
  assert.equal(parseClientMessage({ type: 'watch', payload: {} }), null);
});

test('chat messages are trimmed and kept to a sensible length', () => {
  assert.deepEqual(parseClientMessage({ type: 'chat_join', payload: { all: true } }), {
    type: 'chat_join',
    payload: {}
  });
  assert.deepEqual(parseClientMessage({ type: 'chat_send', payload: { text: '  good game  ', userId: 1 } }), {
    type: 'chat_send',
    payload: { text: 'good game' }
  });
  assert.equal(parseClientMessage({ type: 'chat_send', payload: { text: '   ' } }), null);
  assert.equal(parseClientMessage({ type: 'chat_send', payload: { text: 'x'.repeat(CHAT_MAX_LENGTH + 1) } }), null);
  assert.equal(parseClientMessage({ type: 'chat_send', payload: { text: 7 } }), null);
});

test('the browser accepts the chat messages the server sends', () => {
  assert.equal(parseServerMessage({ type: 'chat_history', payload: { messages: [] } })?.type, 'chat_history');
  assert.equal(parseServerMessage({ type: 'chat_message', payload: { id: 1 } })?.type, 'chat_message');
});
