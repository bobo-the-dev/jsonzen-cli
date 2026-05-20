import { describe, expect, it, vi } from 'vitest';

describe('lib/version readVersion', () => {
  it('returns the package.json version as a semver-shaped string', async () => {
    const { readVersion } = await import('../../src/lib/version');
    const v = readVersion();
    expect(v).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('falls back to "0.0.0" when no package.json can be read', async () => {
    vi.resetModules();
    vi.doMock('node:fs', () => ({
      readFileSync: () => {
        throw new Error('synthetic ENOENT for test');
      },
    }));
    const mod = await import('../../src/lib/version');
    expect(mod.readVersion()).toBe('0.0.0');
    vi.doUnmock('node:fs');
    vi.resetModules();
  });

  it('falls back to "0.0.0" when package.json lacks a string version', async () => {
    vi.resetModules();
    vi.doMock('node:fs', () => ({
      readFileSync: () => '{"name":"x"}',
    }));
    const mod = await import('../../src/lib/version');
    expect(mod.readVersion()).toBe('0.0.0');
    vi.doUnmock('node:fs');
    vi.resetModules();
  });
});
