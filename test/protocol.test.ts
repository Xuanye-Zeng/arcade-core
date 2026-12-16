import test from 'node:test';
import assert from 'node:assert/strict';
import { isRoomCode, parseClientMessage, parseServerMessage } from '../src/index.js';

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
