'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const captureService = require('../src/services/capture.service');

const VALID_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

test('capture pipeline returns validated PNG bytes and metadata', async (t) => {
  const originalCapture = captureService.captureScreenshot;
  t.after(() => {
    captureService.captureScreenshot = originalCapture;
    captureService.isProcessing = false;
  });
  captureService.captureScreenshot = async () => ({
    image: { toPNG: () => Buffer.from(VALID_PNG) },
    metadata: { displayId: 1, sourceName: 'test display' }
  });

  const result = await captureService.captureAndProcess();
  assert.equal(result.mimeType, 'image/png');
  assert.equal(result.imageBuffer.equals(VALID_PNG), true);
  assert.deepEqual(result.metadata.validation, {
    bytes: VALID_PNG.length,
    width: 1,
    height: 1,
    signature: 'PNG'
  });
  assert.equal(captureService.isProcessing, false);
});

test('capture pipeline rejects corrupt native image output and releases its lock', async (t) => {
  const originalCapture = captureService.captureScreenshot;
  t.after(() => {
    captureService.captureScreenshot = originalCapture;
    captureService.isProcessing = false;
  });
  captureService.captureScreenshot = async () => ({
    image: { toPNG: () => Buffer.from('not a png') },
    metadata: {}
  });

  await assert.rejects(() => captureService.captureAndProcess(), /valid PNG or JPEG/i);
  assert.equal(captureService.isProcessing, false);
});
