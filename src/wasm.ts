import init, {
  childFilename,
  hexToSignature,
  initSync,
  matchPacketPages,
  perceptualHashGray,
  perceptualHashGray64,
  perceptualHashGray64Hex,
  perceptualHashGrayHex,
  perceptualHashRgb,
  perceptualHashRgba,
  perceptualHashRgbaHex,
  signatureSimilarity,
  signatureSimilarityPercent,
  signatureToHex,
  sourceMapRanges,
  splitRanges,
} from './vendor/pdf-packets-wasm/pdf_packets_wasm.js';
import wasmUrl from './vendor/pdf-packets-wasm/pdf_packets_wasm_bg.wasm?url';

let initPromise: Promise<void> | undefined;
let initialized = false;

/** Initialize the bundled pdf-packets WASM engine in the browser (idempotent). */
export function initPacketEngine(): Promise<void> {
  if (initialized) return Promise.resolve();
  if (!initPromise) {
    initPromise = init({ module_or_path: wasmUrl })
      .then(() => {
        initialized = true;
      })
      .catch((error) => {
        initPromise = undefined;
        throw error;
      });
  }
  return initPromise;
}

/** Initialize the bundled pdf-packets WASM engine synchronously from raw WASM bytes. */
export function initPacketEngineSync(bytes: BufferSource): void {
  if (initialized) return;
  initSync({ module: bytes });
  initialized = true;
}

export {
  childFilename,
  hexToSignature,
  matchPacketPages,
  perceptualHashGray,
  perceptualHashGray64,
  perceptualHashGray64Hex,
  perceptualHashGrayHex,
  perceptualHashRgb,
  perceptualHashRgba,
  perceptualHashRgbaHex,
  signatureSimilarity,
  signatureSimilarityPercent,
  signatureToHex,
  sourceMapRanges,
  splitRanges,
};
