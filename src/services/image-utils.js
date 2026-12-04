'use strict';

const zlib = require('zlib');

const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 50 * 1000 * 1000;
const SUPPORTED_MIME_TYPES = new Set(['image/png', 'image/jpeg']);

function detectMimeType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[buffer.length - 2] === 0xff && buffer[buffer.length - 1] === 0xd9) {
    return 'image/jpeg';
  }
  return null;
}

let crcTable = null;
function crc32(buffer) {
  if (!crcTable) {
    crcTable = Array.from({ length: 256 }, (_, value) => {
      let crc = value;
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
      return crc >>> 0;
    });
  }
  let crc = 0xffffffff;
  for (const byte of buffer) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 0xff];
  return (crc ^ 0xffffffff) >>> 0;
}

function inspectPng(buffer) {
  if (buffer.length < 45) return null;
  let offset = 8;
  let header = null;
  let sawEnd = false;
  const compressedParts = [];

  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const typeStart = offset + 4;
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const chunkEnd = dataEnd + 4;
    if (chunkEnd > buffer.length) throw new Error('PNG contains a truncated chunk.');
    const type = buffer.toString('ascii', typeStart, dataStart);
    const expectedCrc = buffer.readUInt32BE(dataEnd);
    const actualCrc = crc32(buffer.subarray(typeStart, dataEnd));
    if (expectedCrc !== actualCrc) throw new Error(`PNG ${type} chunk checksum is invalid.`);

    if (type === 'IHDR') {
      if (header || length !== 13) throw new Error('PNG has an invalid IHDR chunk.');
      header = {
        width: buffer.readUInt32BE(dataStart),
        height: buffer.readUInt32BE(dataStart + 4),
        bitDepth: buffer[dataStart + 8],
        colorType: buffer[dataStart + 9],
        interlace: buffer[dataStart + 12]
      };
    } else if (type === 'IDAT') {
      compressedParts.push(buffer.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      if (length !== 0) throw new Error('PNG has an invalid IEND chunk.');
      sawEnd = true;
      offset = chunkEnd;
      break;
    }
    offset = chunkEnd;
  }

  if (!header || !compressedParts.length || !sawEnd) throw new Error('PNG is missing required image chunks.');
  if (header.width < 1 || header.height < 1 || header.width * header.height > MAX_IMAGE_PIXELS) {
    throw new Error(`PNG dimensions are invalid or exceed ${MAX_IMAGE_PIXELS.toLocaleString()} pixels.`);
  }

  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[header.colorType];
  if (!channels) throw new Error(`PNG color type ${header.colorType} is unsupported.`);
  const expectedBytes = header.interlace === 0
    ? header.height * (1 + Math.ceil(header.width * channels * header.bitDepth / 8))
    : null;
  let inflated;
  try {
    inflated = zlib.inflateSync(Buffer.concat(compressedParts), {
      maxOutputLength: Math.min((expectedBytes || MAX_IMAGE_BYTES * 4) + 1024, 256 * 1024 * 1024)
    });
  } catch (error) {
    throw new Error(`PNG compressed image data is invalid: ${error.message}`);
  }
  if (expectedBytes !== null && inflated.length !== expectedBytes) {
    throw new Error(`PNG decoded byte length is invalid: expected ${expectedBytes}, received ${inflated.length}.`);
  }
  return { width: header.width, height: header.height };
}

function readJpegDimensions(buffer) {
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    if (marker === 0xd8 || marker === 0xd9) {
      offset += 2;
      continue;
    }
    if (offset + 4 > buffer.length) break;
    const length = buffer.readUInt16BE(offset + 2);
    if (length < 2 || offset + 2 + length > buffer.length) break;
    if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf)) {
      return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  return null;
}

function inspectImageBuffer(input, declaredMimeType) {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input || []);
  if (!buffer.length) throw new Error('Image is empty. Capture or choose a non-empty PNG/JPEG file.');
  if (buffer.length > MAX_IMAGE_BYTES) throw new Error(`Image is too large (${buffer.length} bytes). Maximum is ${MAX_IMAGE_BYTES} bytes.`);

  const detectedMimeType = detectMimeType(buffer);
  if (!detectedMimeType) throw new Error('Image bytes are not a valid PNG or JPEG file.');
  if (declaredMimeType && !SUPPORTED_MIME_TYPES.has(declaredMimeType)) {
    throw new Error(`Unsupported image MIME type: ${declaredMimeType}. Use image/png or image/jpeg.`);
  }
  if (declaredMimeType && declaredMimeType !== detectedMimeType) {
    throw new Error(`Image MIME mismatch: declared ${declaredMimeType}, detected ${detectedMimeType}.`);
  }

  const dimensions = detectedMimeType === 'image/png'
    ? inspectPng(buffer)
    : readJpegDimensions(buffer);
  if (!dimensions || dimensions.width < 1 || dimensions.height < 1) {
    throw new Error('Could not read valid image dimensions from the image bytes.');
  }

  const base64 = buffer.toString('base64');
  if (!Buffer.from(base64, 'base64').equals(buffer)) {
    throw new Error('Base64 image round-trip validation failed.');
  }

  return {
    buffer,
    mimeType: detectedMimeType,
    bytes: buffer.length,
    width: dimensions.width,
    height: dimensions.height,
    base64,
    signature: detectedMimeType === 'image/png' ? 'PNG' : 'JPEG'
  };
}

module.exports = { MAX_IMAGE_BYTES, MAX_IMAGE_PIXELS, SUPPORTED_MIME_TYPES, detectMimeType, inspectImageBuffer };
