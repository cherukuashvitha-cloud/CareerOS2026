import { describe, expect, it, vi } from 'vitest';
import {
  createOtpForIdentifier,
  hashSecret,
  normalizeIdentifier,
  signToken,
  validatePasswordStrength,
  verifyOtpForIdentifier,
  verifySecret,
  verifyToken,
} from '../../server/auth';

describe('server/auth security helpers', () => {
  it('normalizes valid emails and mobile numbers and rejects invalid inputs', () => {
    expect(normalizeIdentifier('  Student@College.EDU ')).toEqual({
      normalized: 'student@college.edu',
      type: 'email',
    });
    expect(normalizeIdentifier('+91 98765-43210')).toEqual({
      normalized: '+919876543210',
      type: 'mobile',
    });
    expect(normalizeIdentifier('9876543210')).toEqual({
      normalized: '9876543210',
      type: 'mobile',
    });
    expect(normalizeIdentifier('12345')).toBeNull();
    expect(normalizeIdentifier('invalid-email')).toBeNull();
  });

  it('enforces strong passwords (min 8 chars, at least one letter and one number)', () => {
    expect(validatePasswordStrength('short1')).toMatch(/at least 8/i);
    expect(validatePasswordStrength('onlyletters')).toMatch(/letter and one number/i);
    expect(validatePasswordStrength('12345678')).toMatch(/letter and one number/i);
    expect(validatePasswordStrength('MindPath2027')).toBeNull();
  });

  it('hashes and verifies secrets using random per-secret salts', () => {
    const h1 = hashSecret('SecretPass1');
    const h2 = hashSecret('SecretPass1');
    expect(h1).not.toBe(h2);
    expect(verifySecret('SecretPass1', h1)).toBe(true);
    expect(verifySecret('WrongPass1', h1)).toBe(false);
  });

  it('signs and verifies HMAC tokens and rejects tampered or expired tokens', () => {
    const valid = signToken({ purpose: 'session', sub: 'student@edu.org' }, 60_000);
    const decoded = verifyToken<{ purpose: string; sub: string }>(valid);
    expect(decoded?.sub).toBe('student@edu.org');

    const tampered = `${valid.slice(0, -1)}X`;
    expect(verifyToken(tampered)).toBeNull();

    const expired = signToken({ purpose: 'session', sub: 'student@edu.org' }, -1000);
    expect(verifyToken(expired)).toBeNull();
  });

  it('creates 6-digit OTP challenges, blocks excessive wrong attempts, and issues verification tokens on success', () => {
    const id = 'test-otp@mindpath.edu';
    const { otp, expiresInSeconds } = createOtpForIdentifier(id, 'email');
    expect(otp).toMatch(/^\d{6}$/);
    expect(expiresInSeconds).toBe(300);

    // Wrong OTP attempt returns error
    const wrong = verifyOtpForIdentifier(id, '000000');
    if (otp !== '000000') {
      expect(wrong.ok).toBe(false);
    }

    // Correct OTP succeeds and issues otp-verified token
    const success = verifyOtpForIdentifier(id, otp);
    expect(success.ok).toBe(true);
    if (success.ok) {
      const payload = verifyToken<{ purpose: string; sub: string }>(success.verificationToken);
      expect(payload?.purpose).toBe('otp-verified');
      expect(payload?.sub).toBe(id);
    }

    // Reusing consumed OTP fails
    expect(verifyOtpForIdentifier(id, otp).ok).toBe(false);
  });

  it('locks out OTP after 5 failed attempts and handles expiry cleanly', () => {
    const id = 'lockout@mindpath.edu';
    const { otp } = createOtpForIdentifier(id, 'email');
    const badOtp = otp === '111111' ? '222222' : '111111';

    for (let i = 0; i < 5; i++) {
      expect(verifyOtpForIdentifier(id, badOtp).ok).toBe(false);
    }
    // 6th attempt even with real OTP is locked out
    const locked = verifyOtpForIdentifier(id, otp);
    expect(locked.ok).toBe(false);
    if (!locked.ok) {
      expect(locked.error).toMatch(/too many incorrect otp attempts/i);
    }

    // Expiry check
    vi.useFakeTimers();
    try {
      const id2 = 'expired@mindpath.edu';
      const challenge = createOtpForIdentifier(id2, 'email');
      vi.advanceTimersByTime(6 * 60 * 1000);
      const expiredRes = verifyOtpForIdentifier(id2, challenge.otp);
      expect(expiredRes.ok).toBe(false);
      if (!expiredRes.ok) {
        expect(expiredRes.error).toMatch(/expired/i);
      }
    } finally {
      vi.useRealTimers();
    }
  });
});
