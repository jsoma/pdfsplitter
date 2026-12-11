import { readFileSync } from 'node:fs';
import { initPacketEngineSync } from '../../src/wasm';

const wasmBytes = readFileSync(
  new URL('../../src/vendor/pdf-packets-wasm/pdf_packets_wasm_bg.wasm', import.meta.url),
);
initPacketEngineSync(wasmBytes);
