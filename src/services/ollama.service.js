'use strict';

const http = require('http');
const https = require('https');
const config = require('../core/config');
const logger = require('../core/logger').createServiceLogger('OLLAMA');

class OllamaService {
  getSettings() {
    return {
      baseUrl: (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, ''),
      model: process.env.OLLAMA_MODEL || '',
      timeout: Number(process.env.OLLAMA_TIMEOUT_MS) || Math.max(config.get('llm.openai.timeout') || 30000, 120000),
      maxOutputTokens: Math.max(64, Number(process.env.OLLAMA_MAX_TOKENS) || 2048),
      think: process.env.OLLAMA_THINK === 'true'
    };
  }

  isConfigured() {
    return Boolean(this.getSettings().model);
  }

  async listModels() {
    const { baseUrl, timeout } = this.getSettings();
    const result = await this._request(`${baseUrl}/api/tags`, { method: 'GET', timeout });
    return Array.isArray(result.models) ? result.models.map((entry) => entry.name).filter(Boolean) : [];
  }

  async analyzeImage({ base64, prompt, systemPrompt }) {
    const { baseUrl, model, timeout, maxOutputTokens, think } = this.getSettings();
    if (!model) throw new Error('Ollama is not configured. Set OLLAMA_MODEL to a multimodal model such as qwen3-vl.');
    const startedAt = Date.now();
    const body = {
      model,
      stream: false,
      think,
      options: { temperature: 0.2, num_predict: maxOutputTokens },
      messages: [
        ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
        { role: 'user', content: prompt, images: [base64] }
      ]
    };
    const result = await this._request(`${baseUrl}/api/chat`, { method: 'POST', body, timeout });
    const text = result?.message?.content;
    if (!text || !text.trim()) throw new Error(`Ollama model ${model} returned no text.`);
    logger.info('Ollama image request succeeded', { model, durationMs: Date.now() - startedAt, responseLength: text.length });
    return { text: text.trim(), model, durationMs: Date.now() - startedAt };
  }

  _request(urlString, { method, body, timeout }) {
    const url = new URL(urlString);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('OLLAMA_BASE_URL must use http or https.');
    const payload = body ? JSON.stringify(body) : null;
    const transport = url.protocol === 'https:' ? https : http;
    return new Promise((resolve, reject) => {
      const request = transport.request(url, {
        method,
        timeout,
        headers: payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}
      }, (response) => {
        let data = '';
        response.setEncoding('utf8');
        response.on('data', (chunk) => { data += chunk; });
        response.on('end', () => {
          let parsed;
          try { parsed = data ? JSON.parse(data) : {}; } catch (_) { parsed = null; }
          if (response.statusCode < 200 || response.statusCode >= 300) {
            const error = new Error(`Ollama HTTP ${response.statusCode}: ${parsed?.error || data.slice(0, 300) || 'request failed'}`);
            error.status = response.statusCode;
            reject(error);
            return;
          }
          if (!parsed) {
            reject(new Error('Ollama returned invalid JSON.'));
            return;
          }
          resolve(parsed);
        });
      });
      request.on('timeout', () => request.destroy(new Error(`Ollama request timed out after ${timeout}ms.`)));
      request.on('error', (error) => {
        const wrapped = new Error(`Cannot reach Ollama at ${url.origin}: ${error.message}`, { cause: error });
        wrapped.code = error.code;
        reject(wrapped);
      });
      if (payload) request.write(payload);
      request.end();
    });
  }
}

module.exports = new OllamaService();
