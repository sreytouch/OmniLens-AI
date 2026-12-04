'use strict';

const path = require('path');
const { app } = require('electron');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
process.env.AI_PROVIDER = 'openai';
process.env.GEMINI_ENABLED = 'false';
process.env.LLM_STREAMING_ENABLED = 'false';
process.env.LLM_MAX_RETRIES = '0';
process.env.OPENAI_MAX_OUTPUT_TOKENS = process.env.OPENAI_MAX_OUTPUT_TOKENS || '128';

const VALID_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

app.whenReady().then(async () => {
  const llmService = require('../src/services/llm.service');
  const output = {
    runtime: { electron: process.versions.electron, node: process.versions.node },
    provider: llmService.getProvider(),
    keyConfigured: Boolean(process.env.OPENAI_API_KEY),
    text: null,
    image: null
  };
  try {
    const text = await llmService.testConnection();
    output.text = {
      success: text.success,
      provider: text.provider,
      model: text.model,
      errorType: text.errorType || null,
      latency: text.latency
    };

    const image = await llmService.processImageWithSkill(VALID_PNG, 'image/png', 'dsa', [], 'javascript');
    output.image = {
      success: true,
      provider: image.metadata.provider,
      model: image.metadata.model,
      processingTime: image.metadata.processingTime,
      responseLength: image.response.length
    };
  } catch (error) {
    output.image = {
      success: false,
      ...llmService.getErrorDetails(error)
    };
  } finally {
    process.stdout.write(`OPENAI_ELECTRON_SMOKE ${JSON.stringify(output)}\n`);
    app.quit();
  }
}).catch((error) => {
  process.stderr.write(`OPENAI_ELECTRON_SMOKE ${JSON.stringify({ success: false, error: error.message })}\n`);
  app.exit(1);
});
