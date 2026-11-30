// Reads barcodes from camera frames on a background thread, so the camera
// preview on the page keeps running smoothly while a frame is analysed.
importScripts('vendor/barcode-detector-ponyfill.js');

const api = self.BarcodeDetectionAPI;
api.prepareZXingModule({
  overrides: { locateFile: (path, prefix) => (path.endsWith('.wasm') ? new URL(`vendor/${path}`, self.location.href).href : prefix + path) },
});
const detector = new api.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });

self.onmessage = async (event) => {
  const { id, width, height, buffer } = event.data;
  let codes = [];
  try {
    const found = await detector.detect(new ImageData(new Uint8ClampedArray(buffer), width, height));
    codes = found.map((c) => ({ rawValue: c.rawValue, format: c.format }));
  } catch { /* an unreadable frame is simply a frame without a code */ }
  self.postMessage({ id, codes });
};

self.postMessage({ ready: true });
