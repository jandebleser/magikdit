// Reads barcodes from camera frames on a background thread, so the camera
// preview on the page keeps running smoothly while a frame is analysed.
// Uses the browser's own reader when this thread has one (Chrome on Android),
// otherwise the bundled ZXing reader. "scan-worker.js#zxing" forces the latter.
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];

async function nativeReader() {
  if (self.location.hash === '#zxing' || !('BarcodeDetector' in self)) return null;
  try {
    const supported = await self.BarcodeDetector.getSupportedFormats();
    if (!supported.includes('ean_13')) return null;
    const detector = new self.BarcodeDetector({ formats: FORMATS.filter((f) => supported.includes(f)) });
    return (image) => detector.detect(image);
  } catch {
    return null;
  }
}

function zxingReader() {
  importScripts('vendor/barcode-detector-ponyfill.js');
  const api = self.BarcodeDetectionAPI;
  api.prepareZXingModule({
    overrides: { locateFile: (path, prefix) => (path.endsWith('.wasm') ? new URL(`vendor/${path}`, self.location.href).href : prefix + path) },
  });
  const detector = new api.BarcodeDetector({ formats: FORMATS });
  // An unreadable frame is simply a frame without a code.
  return (image) => detector.detect(image).catch(() => []);
}

const reader = (async () => {
  let read = await nativeReader();
  const engine = read ? 'native' : 'zxing';
  read ??= zxingReader();
  self.postMessage({ ready: true, engine });
  return read;
})();
reader.catch(() => self.postMessage({ failed: true }));

// A frame arrives either as an ImageBitmap or as raw pixels.
self.onmessage = async (event) => {
  const { id, bitmap, width, height, buffer } = event.data;
  let codes = [];
  let error;
  try {
    const read = await reader;
    const found = await read(bitmap || new ImageData(new Uint8ClampedArray(buffer), width, height));
    codes = found.map((c) => ({ rawValue: c.rawValue, format: c.format }));
  } catch (err) {
    error = String(err?.message || err);
  }
  bitmap?.close();
  self.postMessage({ id, codes, error });
};
