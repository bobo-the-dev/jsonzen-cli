import { describe, expect, it } from 'vitest';

import { jwtCommand } from '../../src/commands/jwt';
import { runInProcess } from '../_inprocess';

const TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

describe('jwt command (in-process)', () => {
  it('decodes a token passed as a positional argument', async () => {
    const r = await runInProcess(jwtCommand(), ['jwt', 'decode', TOKEN]);
    expect(r.exitCode).toBe(0);
    const parsed = JSON.parse(r.stdout) as { payload: { sub: string } };
    expect(parsed.payload.sub).toBe('1234567890');
  });

  it('decodes a "Bearer ..." prefixed token', async () => {
    const r = await runInProcess(jwtCommand(), ['jwt', 'decode', `Bearer ${TOKEN}`]);
    expect(r.exitCode).toBe(0);
  });

  it('reads from stdin when token arg is "-"', async () => {
    const r = await runInProcess(jwtCommand(), ['jwt', 'decode', '-'], TOKEN);
    expect(r.exitCode).toBe(0);
  });

  it('reads from stdin when token arg is omitted', async () => {
    const r = await runInProcess(jwtCommand(), ['jwt', 'decode'], TOKEN);
    expect(r.exitCode).toBe(0);
  });

  it('rejects a malformed token with exit 3', async () => {
    const r = await runInProcess(jwtCommand(), ['jwt', 'decode', 'not-a-jwt']);
    expect(r.exitCode).toBe(3);
  });

  it('emits nulls for missing iat/exp/nbf claims', async () => {
    // header {alg:HS256,typ:JWT}; payload {sub:x} — no iat/exp/nbf.
    const t = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ4In0.sig';
    const r = await runInProcess(jwtCommand(), ['jwt', 'decode', t]);
    expect(r.exitCode).toBe(0);
    const parsed = JSON.parse(r.stdout) as {
      expiresAt: null;
      issuedAt: null;
      notBefore: null;
    };
    expect(parsed.expiresAt).toBeNull();
    expect(parsed.issuedAt).toBeNull();
    expect(parsed.notBefore).toBeNull();
  });

  it('emits ISO strings for date claims when present', async () => {
    // header {alg:HS256, typ:JWT}; payload {sub:x, iat:1577836800, exp:4102358400, nbf:1577836800}
    const t =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ4IiwiaWF0IjoxNTc3ODM2ODAwLCJleHAiOjQxMDIzNTg0MDAsIm5iZiI6MTU3NzgzNjgwMH0.sig';
    const r = await runInProcess(jwtCommand(), ['jwt', 'decode', t]);
    expect(r.exitCode).toBe(0);
    const parsed = JSON.parse(r.stdout) as {
      expiresAt: string;
      issuedAt: string;
      notBefore: string;
    };
    expect(parsed.expiresAt).toMatch(/^2099-/);
    expect(parsed.issuedAt).toMatch(/^2020-/);
    expect(parsed.notBefore).toMatch(/^2020-/);
  });
});
