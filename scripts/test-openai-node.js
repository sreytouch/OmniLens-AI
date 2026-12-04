'use strict';

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
process.env.AI_PROVIDER = 'openai';
process.env.LLM_STREAMING_ENABLED = 'false';
process.env.LLM_MAX_RETRIES = '0';

(async () => {
  const llmService = require('../src/services/llm.service');
  const result = await llmService.testConnection();
  process.stdout.write(`OPENAI_NODE_SMOKE ${JSON.stringify({
    runtime: process.version,
    provider: result.provider,
    model: result.model,
    success: result.success,
    errorType: result.errorType || null,
    latency: result.latency,
    keyConfigured: Boolean(process.env.OPENAI_API_KEY)
  })}\n`);
  process.exitCode = result.success ? 0 : 2;
})().catch((error) => {
  process.stderr.write(`OPENAI_NODE_SMOKE ${JSON.stringify({ success: false, error: error.message })}\n`);
  process.exitCode = 1;
});
