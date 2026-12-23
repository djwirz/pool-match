import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CONTRACT_VERSION } from './index.ts';

describe('scaffold', () => {
  it('names the first contract version', () => {
    expect(CONTRACT_VERSION).toBe(1);
  });

  it('has fast-check wired in', async () => {
    await fc.assert(fc.property(fc.integer(), (n) => n + 0 === n));
  });
});
