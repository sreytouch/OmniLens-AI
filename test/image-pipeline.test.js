'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { inspectImageBuffer } = require('../src/services/image-utils');
const llmService = require('../src/services/llm.service');
const geminiService = require('../src/services/gemini.service');
const openaiService = require('../src/services/openai.service');
const config = require('../src/core/config');

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');

function preserve(t) {
  const snapshot = { provider: process.env.AI_PROVIDER, generate: geminiService.generate, client: geminiService.client,
    model: geminiService.model, timeout: config.get('llm.gemini.timeout'), openaiCreate: openaiService.createResponse };
  t.after(() => {
    if (snapshot.provider === undefined) delete process.env.AI_PROVIDER; else process.env.AI_PROVIDER = snapshot.provider;
    geminiService.generate = snapshot.generate;
    geminiService.client = snapshot.client;
    geminiService.model = snapshot.model;
    openaiService.createResponse = snapshot.openaiCreate;
    config.set('llm.gemini.timeout', snapshot.timeout);
    geminiService.cancelActiveRequest('test cleanup');
  });
}

test('validates screenshot bytes, MIME type, dimensions, and Base64', () => {
  const image = inspectImageBuffer(PNG, 'image/png');
  assert.deepEqual([image.mimeType, image.width, image.height], ['image/png', 1, 1]);
  assert.equal(Buffer.from(image.base64, 'base64').equals(PNG), true);
  assert.throws(() => inspectImageBuffer(Buffer.alloc(0), 'image/png'), /empty/i);
  assert.throws(() => inspectImageBuffer(PNG, 'image/jpeg'), /MIME mismatch/i);
});

test('Gemini is the automatic provider with the requested default model', () => {
  const priorProvider = process.env.AI_PROVIDER;
  delete process.env.AI_PROVIDER;
  try {
    assert.equal(llmService.getProvider(), 'gemini');
    assert.equal(config.get('llm.gemini.model'), 'gemini-3.1-flash-lite');
    assert.equal(require('../package.json').dependencies['@google/genai'], '^2.9.0');
  } finally { if (priorProvider !== undefined) process.env.AI_PROVIDER = priorProvider; }
});

test('image, text, and voice requests use Gemini and never OpenAI', async (t) => {
  preserve(t);
  process.env.AI_PROVIDER = 'gemini';
  geminiService.model = 'gemini-3.1-flash-lite';
  const calls = [];
  geminiService.generate = async (request) => {
    calls.push(request);
    return { text: 'Gemini response', durationMs: 3, statusCode: 200, apiRequestId: `g_${calls.length}`, usage: {} };
  };
  openaiService.createResponse = async () => { throw new Error('OpenAI must not be called'); };
  const image = await llmService.processImageWithSkill(PNG, 'image/png', 'dsa', [], 'javascript');
  const text = await llmService.processTextWithSkill('binary search', 'dsa', [], 'javascript');
  const voice = await llmService.processTranscriptionWithIntelligentResponse('What is a heap?', 'dsa', [], 'javascript');
  assert.deepEqual([image.metadata.provider, text.metadata.provider, voice.metadata.provider], ['gemini', 'gemini', 'gemini']);
  assert.equal(calls.length, 3);
  assert.equal(calls[0].contents[0].parts[1].inlineData.mimeType, 'image/png');
  assert.equal(Buffer.from(calls[0].contents[0].parts[1].inlineData.data, 'base64').equals(PNG), true);
});

test('@google/genai 2.9 request uses config fields, one attempt, and no discovery', async (t) => {
  preserve(t);
  let captured;
  geminiService.model = 'gemini-3.1-flash-lite';
  geminiService.client = { models: { generateContent: async (request) => {
    captured = request;
    return { text: 'OK', usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 } };
  } } };
  const result = await geminiService.generate({ contents: 'test', systemInstruction: 'brief', maxOutputTokens: 16 });
  assert.equal(result.text, 'OK');
  assert.equal(captured.model, 'gemini-3.1-flash-lite');
  assert.equal(captured.config.systemInstruction, 'brief');
  assert.equal(captured.config.httpOptions.retryOptions.attempts, 1);
  assert.equal(typeof captured.config.abortSignal?.aborted, 'boolean');
  assert.equal('list' in geminiService.client.models, false);
});

test('Gemini performs one request after an API failure', async (t) => {
  preserve(t);
  let calls = 0;
  geminiService.client = { models: { generateContent: async () => { calls++; throw Object.assign(new Error('RESOURCE_EXHAUSTED'), { status: 429 }); } } };
  await assert.rejects(() => geminiService.generate({ contents: 'test' }), /RESOURCE_EXHAUSTED/);
  assert.equal(calls, 1);
});

test('Gemini timeout aborts and is actionable', async (t) => {
  preserve(t);
  config.set('llm.gemini.timeout', 25);
  geminiService.client = { models: { generateContent: ({ config: requestConfig }) => new Promise((_resolve, reject) => {
    requestConfig.abortSignal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
  }) } };
  await assert.rejects(() => geminiService.generate({ contents: 'test', purpose: 'timeout-test' }), (error) => {
    assert.equal(error.code, 'REQUEST_TIMEOUT');
    assert.equal(llmService.getErrorDetails(error).type, 'TIMEOUT_ERROR');
    return true;
  });
});

test('Gemini request can be cancelled by the visible Cancel action', async (t) => {
  preserve(t);
  config.set('llm.gemini.timeout', 1000);
  geminiService.client = { models: { generateContent: ({ config: requestConfig }) => new Promise((_resolve, reject) => {
    requestConfig.abortSignal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
  }) } };
  const pending = geminiService.generate({ contents: 'test', purpose: 'cancel-test' });
  setImmediate(() => geminiService.cancelActiveRequest('Request cancelled by user'));
  await assert.rejects(() => pending, (error) => error.code === 'REQUEST_CANCELLED');
});

test('all visible request paths clear loading in finally', () => {
  const source = fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8');
  assert.match(source, /analyze-pending-screenshot[\s\S]*?finally\s*{\s*windowManager\.clearLLMLoading\(\)/);
  assert.match(source, /analyze-image[\s\S]*?finally\s*{\s*windowManager\.clearLLMLoading\(\)/);
  assert.match(source, /async processWithLLM[\s\S]*?finally\s*{\s*windowManager\.clearLLMLoading\(\)/);
  assert.match(source, /async processTranscriptionWithLLM[\s\S]*?finally\s*{\s*windowManager\.clearLLMLoading\(\)/);
});

test('Gemini failures are actionable and never fabricate answers', () => {
  const prior = process.env.AI_PROVIDER;
  process.env.AI_PROVIDER = 'gemini';
  try {
    const fallback = llmService.generateFallbackResponse(Object.assign(new Error('RESOURCE_EXHAUSTED quota'), { status: 429 }), 'dsa');
    assert.match(fallback.response, /RATE_LIMIT_ERROR/);
    assert.match(fallback.response, /Gemini free-tier quota/);
    assert.doesNotMatch(fallback.response, /breaking it down into smaller components/i);
  } finally { if (prior === undefined) delete process.env.AI_PROVIDER; else process.env.AI_PROVIDER = prior; }
});
