import { describe, expect, it } from 'vitest';
import { matchPages, perceptualHash, perceptualHashFromRgba, similarity } from '../../src/matching';
import { signatureToHex } from '../../src/wasm';
import type { PageInfo, Signature } from '../../src/types';

function page(number: number, text: string, signature: Signature = Array(256).fill(0)): PageInfo {
  return { number, text, signature, width: 612, height: 792, thumbnail: '' };
}

function leadingBits(count: number): Signature {
  return Array.from({ length: 256 }, (_, index) => Number(index < count));
}

describe('perceptualHash and similarity', () => {
  it('returns a deterministic 256-bit signature and rejects malformed image data', () => {
    const gray = Uint8Array.from({ length: 64 * 64 }, (_, index) => {
      const x = index % 64;
      const y = Math.floor(index / 64);
      return (x * 3 + y * 5) % 256;
    });

    const first = perceptualHash(gray);
    const second = perceptualHash(gray);

    expect(first).toHaveLength(256);
    expect(first).toEqual(second);
    expect(first.every((bit) => bit === 0 || bit === 1)).toBe(true);
    expect(() => perceptualHash(gray.subarray(0, 4095))).toThrow(/4096|64/i);
  });

  it('reports bounded, symmetric similarity with exact endpoints', () => {
    const black = Array(256).fill(0);
    const white = Array(256).fill(1);
    const oneBitApart = [...black];
    oneBitApart[0] = 1;

    expect(similarity(black, black)).toBe(100);
    expect(similarity(black, white)).toBe(0);
    expect(similarity(black, oneBitApart)).toBe(similarity(oneBitApart, black));
    expect(similarity(black, oneBitApart)).toBeGreaterThan(99);
    expect(similarity(black, oneBitApart)).toBeLessThanOrEqual(100);
  });

  it('matches golden pdf-packets ramp, solid white, and solid black hashes', () => {
    const ramp = Uint8Array.from({ length: 64 * 64 }, (_, index) => {
      const x = index % 64;
      const y = Math.floor(index / 64);
      return (x * 3 + y * 5) % 256;
    });
    const rampBits = perceptualHash(ramp);
    const rampHex = signatureToHex(rampBits);
    expect(rampHex).toBe('aaa880003fff6aaa4aa85ffff00007ffad55a9552bf57e0000ff55aa552a546a');

    const whiteBits = perceptualHash(new Uint8Array(64 * 64).fill(255));
    expect(whiteBits[0]).toBe(1);
    expect(whiteBits.slice(1).every((bit) => bit === 0)).toBe(true);
    expect(signatureToHex(whiteBits)).toBe(`8${'0'.repeat(63)}`);

    const blackBits = perceptualHash(new Uint8Array(64 * 64).fill(0));
    expect(blackBits.every((bit) => bit === 0)).toBe(true);
    expect(signatureToHex(blackBits)).toBe('0'.repeat(64));
  });

  it('matches perceptualHash when hashing a 64x64 RGBA buffer via perceptualHashFromRgba', () => {
    const gray = Uint8Array.from({ length: 64 * 64 }, (_, index) => {
      const x = index % 64;
      const y = Math.floor(index / 64);
      return (x * 3 + y * 5) % 256;
    });
    const rgba = new Uint8Array(64 * 64 * 4);
    for (let i = 0; i < gray.length; i += 1) {
      rgba[i * 4] = gray[i];
      rgba[i * 4 + 1] = gray[i];
      rgba[i * 4 + 2] = gray[i];
      rgba[i * 4 + 3] = 255;
    }

    expect(perceptualHashFromRgba(rgba, 64, 64)).toEqual(perceptualHash(gray));
    expect(() => perceptualHashFromRgba(rgba.subarray(0, 100), 64, 64)).toThrow(RangeError);
    expect(() => perceptualHashFromRgba(rgba, 0, 64)).toThrow(RangeError);
    expect(() => perceptualHashFromRgba(rgba, 64.5, 64)).toThrow(RangeError);
  });
});

describe('matchPages text matching', () => {
  const pages = [
    page(1, 'Ｏｆｆｉｃｅ\u00a0of the résumé committee'),
    page(2, 'Routine correspondence'),
    page(3, 'Public administraction memorandum'),
    page(4, 'PUBLIC ADMINISTRATION memorandum'),
    page(5, 'Public administration memorandum'),
  ];

  it('normalizes Unicode compatibility characters, case, and whitespace', () => {
    const result = matchPages({
      pages,
      pageCount: pages.length,
      confirmed: [1],
      rejected: [],
      threshold: 90,
      phrases: [{ text: 'office of the résumé', fuzzy: false }],
      method: 'text',
    });

    expect(result.suggested).not.toContain(1);
    expect(result.pages.find((entry) => entry.page === 1)?.phrase).toBe(true);
    expect(result.pages.find((entry) => entry.page === 2)?.phrase).toBe(false);
  });

  it('allows bounded fuzzy errors only when the phrase opts in', () => {
    const exact = matchPages({
      pages,
      pageCount: pages.length,
      confirmed: [1],
      rejected: [],
      threshold: 90,
      phrases: [{ text: 'public administration', fuzzy: false }],
      method: 'text',
    });
    const fuzzy = matchPages({
      pages,
      pageCount: pages.length,
      confirmed: [1],
      rejected: [5],
      threshold: 90,
      phrases: [{ text: 'public administration', fuzzy: true }],
      method: 'text',
    });

    expect(exact.suggested).not.toContain(3);
    expect(fuzzy.suggested).toContain(3);
    expect(fuzzy.suggested).toContain(4);
    expect(fuzzy.suggested).not.toContain(5);
  });
});

describe('matchPages visual matching', () => {
  it('suggests a candidate closer to a positive example than a negative example', () => {
    const positive = leadingBits(0);
    const candidate = leadingBits(10);
    const negative = leadingBits(64);
    const result = matchPages({
      pages: [
        page(1, 'Confirmed example', positive),
        page(2, 'Close candidate', candidate),
        page(3, 'Unrelated candidate', leadingBits(256)),
        page(4, 'Rejected example', negative),
      ],
      pageCount: 4,
      confirmed: [1],
      rejected: [4],
      threshold: 95,
      phrases: [],
      method: 'visual',
    });

    expect(result.suggested).toContain(2);
    expect(result.suggested).not.toContain(1);
    expect(result.suggested).not.toContain(3);
    expect(result.suggested).not.toContain(4);
    expect(result.pages.find((entry) => entry.page === 2)?.closest).toBe(1);
  });

  it('vetoes an equal negative match and puts the candidate in the review queue', () => {
    const result = matchPages({
      pages: [
        page(1, 'Confirmed example', leadingBits(0)),
        page(2, 'Equidistant candidate', leadingBits(1)),
        page(3, 'Rejected example', leadingBits(2)),
      ],
      pageCount: 3,
      confirmed: [1],
      rejected: [3],
      threshold: 99,
      phrases: [],
      method: 'visual',
    });

    expect(result.suggested).not.toContain(2);
    expect(result.unsure).toContain(2);
    expect(result.pages.find((entry) => entry.page === 2)?.score).toBeCloseTo(99.6, 1);
  });

  it('normalizes page 1 into confirmed and coerces missing fields to null (never undefined)', () => {
    const result = matchPages({
      pages: [
        page(1, 'First page', leadingBits(0)),
        page(2, 'Second page', leadingBits(128)),
      ],
      pageCount: 2,
      confirmed: [],
      rejected: [1],
      threshold: 80,
      phrases: [],
      method: 'manual',
    });

    expect(result.kinds).toEqual([[1]]);
    expect(result.suggested).toEqual([]);
    expect(result.unsure).toEqual([]);
    const page1 = result.pages.find((entry) => entry.page === 1);
    const page2 = result.pages.find((entry) => entry.page === 2);
    expect(page1).toEqual({
      page: 1,
      score: null,
      closest: null,
      kind: 1,
      phrase: false,
      suggested: false,
    });
    expect(page2).toEqual({
      page: 2,
      score: null,
      closest: null,
      kind: null,
      phrase: false,
      suggested: false,
    });
  });
});
