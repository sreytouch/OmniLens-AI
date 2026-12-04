'use strict';

const OpenAI = require('openai');
const config = require('../core/config');
const logger = require('../core/logger').createServiceLogger('OPENAI');

class OpenAIService {
  constructor() {
    this.client = null;
    this.model = null;
    this.activeController = null;
    this.activeRequestId = 0;
  }

  initialize() {
    this.cancelActiveRequest('OpenAI client reinitialized');
    this.client = null;
    this.model = process.env.OPENAI_MODEL || config.get('llm.openai.model') || 'gpt-4.1-mini';
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      logger.warn('OpenAI API key is not configured', { model: this.model });
      return false;
    }

    this.client = new OpenAI({
      apiKey,
      // Electron 45 exposes browser globals in the main process, so the SDK's
      // environment heuristic fires. This module is main-process-only and the
      // key is never bridged to a renderer; enabling this flag is therefore
      // safe while Electron net.fetch remains the actual transport.
      dangerouslyAllowBrowser: true,
      timeout: config.get('llm.openai.timeout') || 20000,
      maxRetries: 0,
      fetch: this._electronCompatibleFetch.bind(this)
    });
    logger.info('OpenAI client initialized successfully', {
      model: this.model,
      timeoutMs: config.get('llm.openai.timeout') || 20000,
      maxRetries: 0,
      streaming: false
    });
    return true;
  }

  isInitialized() {
    return Boolean(this.client);
  }

  cancelActiveRequest(reason = 'Request superseded by a newer request') {
    if (this.activeController && !this.activeController.signal.aborted) {
      this.activeController.abortKind = reason === 'Request cancelled by user' ? 'REQUEST_CANCELLED' : 'REQUEST_SUPERSEDED';
      this.activeController.abort(new Error(reason));
      return true;
    }
    this.activeController = null;
    return false;
  }

  async createResponse({ instructions, input, maxOutputTokens = 4096, purpose = 'response' }) {
    if (!this.client) throw new Error('OpenAI is not initialized. Set OPENAI_API_KEY in .env and restart the application.');

    this.cancelActiveRequest();
    const controller = new AbortController();
    const requestId = ++this.activeRequestId;
    const timeoutMs = config.get('llm.openai.timeout') || 20000;
    this.activeController = controller;
    const timeoutHandle = setTimeout(() => {
      controller.abortKind = 'REQUEST_TIMEOUT';
      controller.abort(new Error(`OpenAI ${purpose} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    const startedAt = Date.now();

    logger.info('OpenAI Responses API request started', {
      provider: 'openai', purpose, requestId, model: this.model,
      requestStartedAt: new Date(startedAt).toISOString(), timeoutMs, maxRetries: 0, streaming: false
    });

    try {
      const response = await this.client.responses.create({
        model: this.model,
        instructions: instructions || undefined,
        input,
        max_output_tokens: maxOutputTokens,
        store: false
      }, {
        signal: controller.signal,
        timeout: timeoutMs,
        maxRetries: 0
      });
      const text = this.extractOutputText(response);
      const apiRequestId = response?._request_id || response?.request_id || response?.id || null;
      const usage = {
        inputTokens: response.usage?.input_tokens || null,
        outputTokens: response.usage?.output_tokens || null,
        totalTokens: response.usage?.total_tokens || null
      };
      logger.info('OpenAI Responses API request succeeded', {
        provider: 'openai',
        purpose,
        requestId,
        model: this.model,
        statusCode: 200,
        durationMs: Date.now() - startedAt,
        responseLength: text.length,
        apiRequestId,
        ...usage
      });
      return { text, response, requestId, apiRequestId, statusCode: 200, usage, durationMs: Date.now() - startedAt };
    } catch (error) {
      if (controller.signal.aborted) {
        const abortError = new Error(
          controller.abortKind === 'REQUEST_TIMEOUT'
            ? `OpenAI ${purpose} timed out after ${timeoutMs}ms`
            : String(controller.signal.reason?.message || 'Request cancelled by user')
        );
        abortError.code = controller.abortKind || 'REQUEST_CANCELLED';
        abortError.cause = error;
        error = abortError;
      }
      logger.error('OpenAI Responses API request failed', {
        provider: 'openai',
        purpose,
        requestId,
        model: this.model,
        statusCode: error?.status || error?.statusCode || null,
        code: error?.code || null,
        errorType: error?.name || 'Error',
        error: String(error?.message || error).slice(0, 1000),
        cause: String(error?.cause?.message || error?.cause || '').slice(0, 500) || null,
        apiRequestId: error?.request_id || error?.requestId || null,
        durationMs: Date.now() - startedAt
      });
      throw error;
    } finally {
      clearTimeout(timeoutHandle);
      if (this.activeController === controller) {
        this.activeController = null;
      }
    }
  }

  extractOutputText(response) {
    if (typeof response?.output_text === 'string' && response.output_text.trim()) {
      return response.output_text.trim();
    }
    const text = (response?.output || [])
      .flatMap((item) => Array.isArray(item?.content) ? item.content : [])
      .filter((part) => part?.type === 'output_text' && typeof part.text === 'string')
      .map((part) => part.text.trim())
      .filter(Boolean)
      .join('\n');
    if (!text) throw new Error('OpenAI returned no output_text.');
    return text;
  }

  async _electronCompatibleFetch(url, init) {
    try {
      const electron = require('electron');
      if (electron?.net && typeof electron.net.fetch === 'function' && electron.app?.isReady?.()) {
        return electron.net.fetch(url, init);
      }
    } catch (_) {
      // Unit tests and ELECTRON_RUN_AS_NODE do not expose Electron's net module.
    }
    return globalThis.fetch(url, init);
  }
}

module.exports = new OpenAIService();
