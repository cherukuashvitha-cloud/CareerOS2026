import { describe, expect, it } from 'vitest';
import {
  isTransientError,
  normalizeAlternatingHistory,
  parseModelJson,
  sanitizeText,
} from '../../server/utils';

describe('server/utils', () => {
  it('sanitizes strings with trimming and length bounds', () => {
    expect(sanitizeText('   Ananya   ', 20)).toBe('Ananya');
    expect(sanitizeText(12345, 20)).toBe('');
    expect(sanitizeText('abcdef', 3)).toBe('abc');
  });

  it('parses raw JSON and markdown-fenced JSON cleanly', () => {
    expect(parseModelJson<{ ok: boolean }>('{"ok":true}')).toEqual({ ok: true });
    expect(parseModelJson<{ step: number }>('```json\n{"step":1}\n```')).toEqual({ step: 1 });
  });

  it('detects transient Gemini availability errors', () => {
    expect(isTransientError(new Error('503 UNAVAILABLE'))).toBe(true);
    expect(isTransientError(new Error('This model is currently experiencing high demand'))).toBe(true);
    expect(isTransientError(new Error('400 INVALID_ARGUMENT'))).toBe(false);
  });

  it('normalizes multi-turn chat history into strict alternating user -> model pairs', () => {
    const normalized = normalizeAlternatingHistory([
      { role: 'model', text: 'Should be skipped because user must go first' },
      { role: 'user', text: 'First question' },
      { role: 'user', text: 'Consecutive duplicate user turn' },
      { role: 'model', text: 'First reply' },
      { role: 'user', text: '   ' }, // empty should be dropped
      { role: 'user', text: 'Trailing unpaired user turn' },
    ]);

    expect(normalized).toEqual([
      { role: 'user', parts: [{ text: 'First question' }] },
      { role: 'model', parts: [{ text: 'First reply' }] },
    ]);
  });

  it('caps normalized chat history at the latest 16 turns before pairing', () => {
    const turns = Array.from({ length: 20 }, (_, i) => ({
      role: i % 2 === 0 ? 'user' : 'model',
      text: `Turn ${i}`,
    }));
    const normalized = normalizeAlternatingHistory(turns);
    expect(normalized).toHaveLength(16);
    expect(normalized[0].parts[0].text).toBe('Turn 4');
    expect(normalized[15].parts[0].text).toBe('Turn 19');
  });
});
