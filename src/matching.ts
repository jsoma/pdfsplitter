import type {
  MatchResult,
  Method,
  OutputDocument,
  PageInfo,
  PhraseRule,
  Signature,
} from './types';
import * as wasm from './wasm';

const DCT_SIZE = 64;
const GRAY_SAMPLE_COUNT = DCT_SIZE * DCT_SIZE;
const SIGNATURE_BITS = 256;
const MAX_U32 = 0xffffffff;

interface WasmStartKind {
  id: number;
  confirmedPages: number[];
}

interface WasmPageMatch {
  page: number;
  visualScore?: number | null;
  closestConfirmedPage?: number | null;
  kindId?: number | null;
  matchedPhrases: string[];
  phrase: boolean;
  suggested: boolean;
}

interface WasmMatchResult {
  kinds: WasmStartKind[];
  pages: WasmPageMatch[];
  suggestedPages: number[];
  unsurePages: number[];
}

function checkedSignature(value: ArrayLike<number>, label: string): Uint8Array {
  if (value == null || value.length !== SIGNATURE_BITS) {
    throw new RangeError(`${label} must contain exactly ${SIGNATURE_BITS} bits`);
  }

  const bits = new Uint8Array(SIGNATURE_BITS);
  for (let index = 0; index < SIGNATURE_BITS; index += 1) {
    const bit = value[index];
    if (bit !== 0 && bit !== 1) {
      throw new TypeError(`${label} must contain only zeroes and ones`);
    }
    bits[index] = bit;
  }
  return bits;
}

function pageSet(values: number[], pageCount: number, label: string): Set<number> {
  if (!Array.isArray(values)) throw new TypeError(`${label} must be an array`);
  const result = new Set<number>();
  for (const page of values) {
    if (!Number.isInteger(page) || page < 1 || page > pageCount) {
      throw new RangeError(`${label} contains a page outside 1..${pageCount}`);
    }
    result.add(page);
  }
  return result;
}

function pageMap(pages: PageInfo[], pageCount: number): Map<number, PageInfo> {
  if (!Array.isArray(pages)) throw new TypeError('pages must be an array');
  const result = new Map<number, PageInfo>();
  for (const page of pages) {
    if (page == null || !Number.isInteger(page.number)
      || page.number < 1 || page.number > pageCount) {
      throw new RangeError(`pages contains a page outside 1..${pageCount}`);
    }
    if (result.has(page.number)) {
      throw new RangeError(`pages contains duplicate page ${page.number}`);
    }
    result.set(page.number, page);
  }
  return result;
}

/** Build a 256-bit perceptual signature from a row-major 64 x 64 gray image. */
export function perceptualHash(gray: ArrayLike<number>): Signature {
  if (gray == null || gray.length !== GRAY_SAMPLE_COUNT) {
    throw new RangeError('gray must contain exactly 4096 samples for a 64 x 64 image');
  }

  const samples = new Float64Array(GRAY_SAMPLE_COUNT);
  for (let index = 0; index < GRAY_SAMPLE_COUNT; index += 1) {
    const sample = gray[index];
    if (typeof sample !== 'number' || !Number.isFinite(sample)) {
      throw new TypeError('gray samples must be finite numbers');
    }
    samples[index] = sample;
  }

  return Array.from(wasm.perceptualHashGray64(samples));
}

/** Build a 256-bit perceptual signature from an arbitrary-size 8-bit RGBA image. */
export function perceptualHashFromRgba(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
): Signature {
  if (rgba == null || !(rgba instanceof Uint8Array || rgba instanceof Uint8ClampedArray)) {
    throw new TypeError('rgba must be a Uint8Array or Uint8ClampedArray');
  }
  if (!Number.isInteger(width) || width < 1 || width > MAX_U32
    || !Number.isInteger(height) || height < 1 || height > MAX_U32) {
    throw new RangeError('width and height must be positive 32-bit integers');
  }
  const expected = width * height * 4;
  if (rgba.byteLength !== expected) {
    throw new RangeError(`rgba must contain exactly ${expected} bytes for a ${width} x ${height} image`);
  }

  const bytes = rgba instanceof Uint8Array
    ? rgba
    : new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.byteLength);
  return Array.from(wasm.perceptualHashRgba(bytes, width, height));
}

/** Return normalized Hamming similarity on the same 0..100 scale as the UI. */
export function similarity(left: Signature, right: Signature): number {
  return wasm.signatureSimilarityPercent(
    checkedSignature(left, 'left signature'),
    checkedSignature(right, 'right signature'),
  );
}

export interface MatchPagesInput {
  pages: PageInfo[];
  pageCount: number;
  confirmed: number[];
  rejected: number[];
  threshold: number;
  phrases: PhraseRule[];
  method: Method;
}

/** Derive advisory starts from one immutable browser-session snapshot. */
export function matchPages({
  pages,
  pageCount,
  confirmed,
  rejected,
  threshold,
  phrases,
  method,
}: MatchPagesInput): MatchResult {
  if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > MAX_U32) {
    throw new RangeError('pageCount must be a positive integer');
  }
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 100) {
    throw new RangeError('threshold must be a finite number from 0 to 100');
  }
  if (method !== 'visual' && method !== 'text' && method !== 'manual') {
    throw new TypeError('method must be visual, text, or manual');
  }
  if (!Array.isArray(phrases)) {
    throw new TypeError('phrases must be an array');
  }

  const validatedPhrases = phrases.map((rule) => {
    if (rule == null || typeof rule.text !== 'string' || typeof rule.fuzzy !== 'boolean') {
      throw new TypeError('phrases must contain text and fuzzy values');
    }
    return { text: rule.text, enabled: true, fuzzy: rule.fuzzy };
  });

  const byNumber = pageMap(pages, pageCount);
  const signatures: Record<string, Uint8Array> = {};
  const ocrText: Record<string, string> = {};
  for (const [number, page] of byNumber) {
    const key = String(number);
    signatures[key] = checkedSignature(page.signature, `signature for page ${number}`);
    if (typeof page.text !== 'string') {
      throw new TypeError(`text for page ${number} must be a string`);
    }
    ocrText[key] = page.text;
  }

  const confirmedPages = pageSet(confirmed, pageCount, 'confirmed');
  const rejectedPages = pageSet(rejected, pageCount, 'rejected');
  confirmedPages.add(1);
  rejectedPages.delete(1);
  for (const page of confirmedPages) {
    if (rejectedPages.has(page)) {
      throw new RangeError('confirmed and rejected pages must be disjoint');
    }
  }

  const result = wasm.matchPacketPages({
    pageCount,
    signatures,
    confirmed: [...confirmedPages],
    rejected: [...rejectedPages],
    threshold,
    ocrText,
    phrases: validatedPhrases,
    mode: method,
  }) as WasmMatchResult;

  return {
    pages: result.pages.map((entry) => ({
      page: entry.page,
      score: entry.visualScore ?? null,
      closest: entry.closestConfirmedPage ?? null,
      kind: entry.kindId ?? null,
      phrase: entry.phrase,
      suggested: entry.suggested,
    })),
    suggested: result.suggestedPages,
    unsure: result.unsurePages,
    kinds: result.kinds.map((kind) => kind.confirmedPages),
  };
}

/** Convert confirmed starts into inclusive, ordered output ranges. */
export function splitRanges(
  pageCount: number,
  starts: number[],
  basename: string,
): OutputDocument[] {
  if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > MAX_U32) {
    throw new RangeError('pageCount must be a positive integer');
  }
  const confirmed = pageSet(starts, pageCount, 'starts');
  confirmed.add(1);
  if (typeof basename !== 'string') {
    throw new TypeError('basename must be a string');
  }

  return wasm.splitRanges(pageCount, [...confirmed], basename) as OutputDocument[];
}
