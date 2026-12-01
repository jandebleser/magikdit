// Reads barcodes on a background thread, so the camera preview on the page
// keeps running smoothly. Uses the browser's own reader when this thread has
// one (Chrome on Android), otherwise the bundled ZXing reader.
// "scan-worker.js#zxing" forces the latter.
//
// Two ways of getting frames:
//   { id, width, height, buffer }       one frame as pixels, answered with { id, codes }
//   { watch: stream, side, interval }   the camera's own stream of frames; this thread
//                                       takes a frame every `interval` ms by itself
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

async function readCodes(image) {
  const read = await reader;
  try {
    return (await read(image)).map((c) => ({ rawValue: c.rawValue, format: c.format }));
  } finally {
    image.close?.();
  }
}

// ---------- the camera's own stream ----------

const LUMA_FIRST = /^(I420|I422|I444|NV12)A?$/; // 8-bit formats whose first plane is brightness
const FOUR_BYTES = /^(RGBA|RGBX|BGRA|BGRX)$/;

// The centre square of a camera frame, `side` pixels wide, as an image the
// reader accepts. Camera frames normally sit in ordinary memory in a format
// that starts with a brightness plane; that plane is all a barcode needs.
async function centreSquare(frame, side) {
  const area = frame.visibleRect;
  const size = Math.min(side, area.width, area.height) & ~1;
  const x = (area.x + (area.width - size) / 2) & ~1;
  const y = (area.y + (area.height - size) / 2) & ~1;
  if (!LUMA_FIRST.test(frame.format) && !FOUR_BYTES.test(frame.format)) {
    return createImageBitmap(frame, x, y, size, size); // unusual format: let the browser convert it
  }
  const rect = { x, y, width: size, height: size };
  const bytes = new Uint8Array(frame.allocationSize({ rect }));
  const [{ offset, stride }] = await frame.copyTo(bytes, { rect });
  const out = new Uint32Array(size * size);
  let i = 0;
  if (LUMA_FIRST.test(frame.format)) {
    for (let row = 0; row < size; row++) {
      let p = offset + row * stride;
      for (let col = 0; col < size; col++) {
        const v = bytes[p++];
        out[i++] = 0xff000000 | (v << 16) | (v << 8) | v;
      }
    }
  } else {
    const view = new DataView(bytes.buffer);
    for (let row = 0; row < size; row++) {
      let p = offset + row * stride;
      for (let col = 0; col < size; col++, p += 4) out[i++] = view.getUint32(p, true) | 0xff000000;
    }
  }
  return new ImageData(new Uint8ClampedArray(out.buffer), size, size);
}

let watched = null;

async function watch(stream, side, interval) {
  const frames = stream.getReader();
  watched = frames;
  let busy = false;
  let last = 0;
  try {
    for (;;) {
      const { value: frame, done } = await frames.read();
      if (done) break;
      const started = performance.now();
      // Every frame is released at once: the camera has only a few to hand out.
      if (busy || started - last < interval || watched !== frames) {
        frame.close();
        continue;
      }
      busy = true;
      last = started;
      const format = frame.format;
      let image;
      try {
        image = await centreSquare(frame, side);
      } finally {
        frame.close();
      }
      const copyMs = performance.now() - started;
      const size = image.width;
      readCodes(image)
        .then((codes) => ({ codes }), (err) => ({ codes: [], error: String(err?.message || err) }))
        .then((result) => {
          busy = false;
          if (watched === frames) self.postMessage({ watching: { ...result, format, size, copyMs, ms: performance.now() - started } });
        });
    }
  } catch (err) {
    if (watched === frames) self.postMessage({ watchFailed: String(err?.message || err) });
  }
}

function unwatch() {
  const frames = watched;
  watched = null;
  frames?.cancel().catch(() => {});
}

self.onmessage = async ({ data }) => {
  if (data.watch) {
    unwatch();
    return watch(data.watch, data.side, data.interval);
  }
  if (data.unwatch) return unwatch();
  const { id, width, height, buffer } = data;
  try {
    self.postMessage({ id, codes: await readCodes(new ImageData(new Uint8ClampedArray(buffer), width, height)) });
  } catch (err) {
    self.postMessage({ id, codes: [], error: String(err?.message || err) });
  }
};
