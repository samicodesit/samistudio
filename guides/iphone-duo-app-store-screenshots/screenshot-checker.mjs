const displays = {
  outer: [1398, 2034],
  inner: [2007, 2853],
};
const pngSignature = [137, 80, 78, 71, 13, 10, 26, 10];
const maxFileSize = 20 * 1024 * 1024;

function readPng(view) {
  if (view.byteLength < 33 || view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452) {
    throw new Error('This PNG has a missing or incomplete image header.');
  }

  const width = view.getUint32(16);
  const height = view.getUint32(20);
  const colorType = view.getUint8(25);
  let alpha = colorType === 4 || colorType === 6 ? 'channel' : null;
  let hasImageData = false;

  for (let offset = 33; offset + 12 <= view.byteLength;) {
    const length = view.getUint32(offset);
    const type = view.getUint32(offset + 4);
    offset += 12 + length;
    if (offset > view.byteLength) break;
    if (type === 0x74524e53 && !alpha) alpha = 'transparency'; // tRNS
    if (type === 0x49444154 && length) hasImageData = true; // IDAT
    if (type === 0x49454e44 && length === 0 && hasImageData) { // IEND
      return { format: 'PNG', width, height, alpha };
    }
  }

  throw new Error('This PNG is incomplete or missing image data.');
}

function readJpeg(view) {
  for (let offset = 2; offset < view.byteLength;) {
    if (view.getUint8(offset++) !== 0xff) break;
    while (offset < view.byteLength && view.getUint8(offset) === 0xff) offset++;
    if (offset + 3 > view.byteLength) break;
    const marker = view.getUint8(offset++);
    if (marker === 0xda || marker === 0xd9) break;

    const length = view.getUint16(offset);
    if (length < 2 || offset + length > view.byteLength) break;
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame && length >= 8) {
      return {
        format: 'JPEG',
        width: view.getUint16(offset + 5),
        height: view.getUint16(offset + 3),
        alpha: null,
      };
    }
    offset += length;
  }

  throw new Error('This JPEG has a missing or incomplete image header.');
}

export function inspectScreenshot(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let details;
  if (pngSignature.every((byte, index) => bytes[index] === byte)) {
    details = readPng(view);
  } else if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    details = readJpeg(view);
  } else {
    throw new Error('Choose a PNG or JPEG screenshot.');
  }

  const { width, height } = details;
  if (!width || !height || width * height > 40_000_000) {
    throw new Error('Choose an image with valid dimensions and at most 40 megapixels.');
  }
  const display = Object.entries(displays).find(([, [short, long]]) =>
    Math.min(width, height) === short && Math.max(width, height) === long,
  )?.[0] ?? null;
  return { ...details, display };
}

function displayName(display) {
  return display === 'outer' ? 'Outer display' : 'Inner display';
}

function expectedSizes(display) {
  const [short, long] = displays[display];
  return short + ' × ' + long + ' or ' + long + ' × ' + short;
}

async function confirmDecodes(bytes, format) {
  const type = format === 'PNG' ? 'image/png' : 'image/jpeg';
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
  } catch {
    throw new Error('The image could not be opened. Try exporting it again.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function connectChecker(checker) {
  const target = checker.querySelector('#screenshot-display');
  const input = checker.querySelector('#screenshot-file');
  const status = checker.querySelector('#screenshot-status');
  const result = checker.querySelector('#screenshot-result');
  let image = null;
  let scan = 0;

  function showResult() {
    const wanted = target.value;
    const dimensionsMatch = image.display && (wanted === 'auto' || wanted === image.display);
    result.querySelector('[data-result="image"]').textContent = image.format + ' · ' + image.width + ' × ' + image.height + ' px';
    const match = image.display ? 'Matches the ' + displayName(image.display).toLowerCase() + '.' : 'Matches neither Duo display.';
    result.querySelector('[data-result="display"]').textContent = dimensionsMatch || wanted === 'auto'
      ? match
      : match + ' Expected ' + expectedSizes(wanted) + ' px for the ' + displayName(wanted).toLowerCase() + '.';
    result.querySelector('[data-result="alpha"]').textContent = image.alpha
      ? (image.alpha === 'channel' ? 'Alpha channel found.' : 'PNG transparency found.') + ' Export without transparency.'
      : 'No alpha channel or transparency found.';

    const pass = dimensionsMatch && !image.alpha;
    status.textContent = pass ? 'Passes these checks' : 'Needs a new export';
    status.dataset.state = pass ? 'pass' : 'fix';
    result.hidden = false;
  }

  input.addEventListener('change', async () => {
    const currentScan = ++scan;
    const [file] = input.files;
    image = null;
    result.hidden = true;
    status.removeAttribute('data-state');
    status.textContent = file ? 'Checking screenshot…' : 'Choose a screenshot to start.';
    if (!file) return;

    try {
      if (file.size > maxFileSize) throw new Error('Choose a screenshot no larger than 20 MB.');
      const bytes = new Uint8Array(await file.arrayBuffer());
      const details = inspectScreenshot(bytes);
      await confirmDecodes(bytes, details.format);
      if (scan !== currentScan) return;
      image = details;
      showResult();
    } catch (error) {
      if (scan !== currentScan) return;
      status.dataset.state = 'fix';
      status.textContent = error instanceof Error ? error.message : 'The file could not be checked.';
    }
  });

  target.addEventListener('change', () => { if (image) showResult(); });
  checker.querySelector('fieldset').disabled = false;
}

if (typeof document !== 'undefined') {
  const checker = document.querySelector('#screenshot-checker');
  if (checker) connectChecker(checker);
}
