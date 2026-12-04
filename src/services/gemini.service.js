'use strict';

const { GoogleGenAI } = require('@google/genai');
const config = require('../core/config');
const logger = require('../core/logger').createServiceLogger('GEMINI');

class GeminiService {
  constructor() {
    this.client = null;
    this.model = null;
    this.activeController = null;
    this.requestSequence = 0;
  }

  initialize() {
    this.cancelActiveRequest('Gemini client reinitialized');
    this.client = null;
    this.model = process.env.GEMINI_MODEL || config.get('llm.gemini.model') || 'gemini-3.1-flash-lite';
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      logger.warn('Gemini API key is not configured', { model: this.model });
      return false;
    }
    this.client = new GoogleGenAI({
      apiKey,
      vertexai: false,
      httpOptions: {
        timeout: config.get('llm.gemini.timeout'),
        retryOptions: { attempts: 1 }
      }
    });
    logger.info('Gemini client initialized', {
      model: this.model,
      timeoutMs: config.get('llm.gemini.timeout'),
      maxRetries: 0,
      streaming: false,
      modelDiscovery: false
    });
    return true;
  }

  cancelActiveRequest(reason = 'Request cancelled by user') {
    if (!this.activeController || this.activeController.signal.aborted) return false;
    this.activeController.abortKind = reason === 'Request cancelled by user' ? 'REQUEST_CANCELLED' : 'REQUEST_SUPERSEDED';
    this.activeController.abort(new Error(reason));
    return true;
  }

  async generate({ contents, systemInstruction, maxOutputTokens, purpose = 'response' }) {
    if (!this.client) throw new Error('Gemini is not initialized. Set GEMINI_API_KEY in .env and restart the application.');
    this.cancelActiveRequest('Request superseded by a newer request');
    const controller = new AbortController();
    const requestId = ++this.requestSequence;
    const timeoutMs = config.get('llm.gemini.timeout');
    this.activeController = controller;
    const startedAt = Date.now();
    const timeoutHandle = setTimeout(() => {
      controller.abortKind = 'REQUEST_TIMEOUT';
      controller.abort(new Error(`Gemini ${purpose} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    logger.info('Gemini request started', {
      provider: 'gemini', purpose, requestId, model: this.model,
      requestStartedAt: new Date(startedAt).toISOString(), timeoutMs,
      maxRetries: 0, streaming: false
    });
    try {
      const response = await this.client.models.generateContent({
        model: this.model,
        contents,
        config: {
          systemInstruction: systemInstruction || undefined,
          temperature: 0.2,
          maxOutputTokens,
          abortSignal: controller.signal,
          httpOptions: { timeout: timeoutMs, retryOptions: { attempts: 1 } }
        }
      });
      const text = this.extractText(response);
      const httpResponse = response?.sdkHttpResponse?.responseInternal;
      const usageMetadata = response?.usageMetadata || {};
      const usage = {
        inputTokens: usageMetadata.promptTokenCount || null,
        outputTokens: usageMetadata.candidatesTokenCount || null,
        totalTokens: usageMetadata.totalTokenCount || null
      };
      const apiRequestId = httpResponse?.headers?.get?.('x-request-id') ||
        httpResponse?.headers?.get?.('x-goog-request-id') || null;
      const result = {
        text, response, requestId, apiRequestId,
        statusCode: httpResponse?.status || 200,
        usage, durationMs: Date.now() - startedAt
      };
      logger.info('Gemini request succeeded', {
        provider: 'gemini', purpose, requestId, apiRequestId, model: this.model,
        statusCode: result.statusCode, durationMs: result.durationMs,
        responseLength: text.length, ...usage
      });
      return result;
    } catch (caught) {
      let error = caught;
      if (controller.signal.aborted) {
        const wrapped = new Error(controller.abortKind === 'REQUEST_TIMEOUT'
          ? `Gemini ${purpose} timed out after ${timeoutMs}ms`
          : String(controller.signal.reason?.message || 'Request cancelled by user'));
        wrapped.code = controller.abortKind || 'REQUEST_CANCELLED';
        wrapped.cause = caught;
        error = wrapped;
      }
      logger.error('Gemini request failed', {
        provider: 'gemini', purpose, requestId, model: this.model,
        statusCode: error?.status || error?.statusCode || null,
        code: error?.code || null,
        error: String(error?.message || error).slice(0, 1000),
        cause: String(error?.cause?.message || error?.cause || '').slice(0, 500) || null,
        durationMs: Date.now() - startedAt
      });
      throw error;
    } finally {
      clearTimeout(timeoutHandle);
      if (this.activeController === controller) this.activeController = null;
    }
  }

  extractText(response) {
    if (typeof response?.text === 'string' && response.text.trim()) return response.text.trim();
    const text = (response?.candidates || [])
      .flatMap((candidate) => candidate?.content?.parts || [])
      .map((part) => typeof part?.text === 'string' ? part.text.trim() : '')
      .filter(Boolean)
      .join('\n');
    if (!text) throw new Error('Gemini returned no text response.');
    return text;
  }
}

module.exports = new GeminiService();
