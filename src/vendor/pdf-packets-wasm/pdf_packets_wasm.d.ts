/* tslint:disable */
/* eslint-disable */

/**
 * Render a safe `.pdf` child filename from a `{packet}/{index}/{start}/{end}/{page}` pattern.
 */
export function childFilename(pattern: string, source_filename: string, index: number, start: number, end: number): string;

/**
 * Convert a 64-character hex string into a 256-element bit array (`0`/`1`).
 */
export function hexToSignature(hex: string): Uint8Array;

/**
 * Rank candidate first pages from visual exemplars and text phrases.
 */
export function matchPacketPages(input: any): any;

/**
 * Compute a 256-bit perceptual signature (256 bytes of 0/1) from an arbitrary-size 8-bit grayscale image.
 */
export function perceptualHashGray(gray: Uint8Array | number[], width: number, height: number): Uint8Array;

/**
 * Compute a 256-bit perceptual signature (256 bytes of 0/1) from a 64x64 grayscale image.
 */
export function perceptualHashGray64(gray: Float64Array | number[]): Uint8Array;

/**
 * Compute a 256-bit perceptual signature (64-char hex) from a 64x64 grayscale image.
 */
export function perceptualHashGray64Hex(gray: Float64Array | number[]): string;

/**
 * Compute a 256-bit perceptual signature (64-char hex) from an arbitrary-size 8-bit grayscale image.
 */
export function perceptualHashGrayHex(gray: Uint8Array | number[], width: number, height: number): string;

/**
 * Compute a 256-bit perceptual signature (256 bytes of 0/1) from an arbitrary-size 8-bit RGB image.
 */
export function perceptualHashRgb(rgb: Uint8Array | number[], width: number, height: number): Uint8Array;

/**
 * Compute a 256-bit perceptual signature (256 bytes of 0/1) from an arbitrary-size 8-bit RGBA image
 * (such as `CanvasRenderingContext2D.getImageData().data`).
 */
export function perceptualHashRgba(rgba: Uint8Array | number[], width: number, height: number): Uint8Array;

/**
 * Compute a 256-bit perceptual signature (64-char hex) from an arbitrary-size 8-bit RGBA image.
 */
export function perceptualHashRgbaHex(rgba: Uint8Array | number[], width: number, height: number): string;

/**
 * Normalized Hamming similarity in `0.0..=1.0`. Accepts a 64-char hex string, `Uint8Array`, or 256-bit number array.
 */
export function signatureSimilarity(left: any, right: any): number;

/**
 * Normalized Hamming similarity in `0.0..=100.0` (matches `pdfsplitter` UI scale).
 */
export function signatureSimilarityPercent(left: any, right: any): number;

/**
 * Convert a 256-element bit array (`0`/`1`) into a 64-character lowercase hex string.
 */
export function signatureToHex(bits: Uint8Array | number[]): string;

/**
 * Resolve confirmed 1-based start pages across one or more source PDFs without crossing boundaries.
 */
export function sourceMapRanges(occurrences: any, starts: Uint32Array | number[]): any;

/**
 * Convert confirmed 1-based starts into ordered inclusive output documents.
 */
export function splitRanges(page_count: number, starts: Uint32Array | number[], basename: string): any;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly childFilename: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number, number];
    readonly hexToSignature: (a: number, b: number) => [number, number, number, number];
    readonly matchPacketPages: (a: any) => [number, number, number];
    readonly perceptualHashGray: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly perceptualHashGray64: (a: number, b: number) => [number, number, number, number];
    readonly perceptualHashGray64Hex: (a: number, b: number) => [number, number, number, number];
    readonly perceptualHashGrayHex: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly perceptualHashRgb: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly perceptualHashRgba: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly perceptualHashRgbaHex: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly signatureSimilarity: (a: any, b: any) => [number, number, number];
    readonly signatureSimilarityPercent: (a: any, b: any) => [number, number, number];
    readonly signatureToHex: (a: number, b: number) => [number, number, number, number];
    readonly sourceMapRanges: (a: any, b: number, c: number) => [number, number, number];
    readonly splitRanges: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
