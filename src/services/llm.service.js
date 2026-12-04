'use strict';

const net = require('net');
const logger = require('../core/logger').createServiceLogger('LLM');
const config = require('../core/config');
const { promptLoader } = require('../../prompt-loader');
const { inspectImageBuffer } = require('./image-utils');
const ollamaService = require('./ollama.service');
const openaiService = require('./openai.service');
const geminiService = require('./gemini.service');

class LLMService {
  constructor() {
    this.requestCount = 0;
    this.errorCount = 0;
    this.model = null;
    this.isInitialized = false;
    this.initializeClient();
  }

  getProvider() {
    const requested = String(process.env.AI_PROVIDER || process.env.LLM_PROVIDER || config.get('llm.provider') || 'gemini').toLowerCase();
    return ['gemini', 'openai', 'ollama'].includes(requested) ? requested : 'gemini';
  }

  initializeClient() {
    if (this.getProvider() === 'ollama') {
      this.model = process.env.OLLAMA_MODEL || null;
      this.isInitialized = ollamaService.isConfigured();
      logger.info('Local Ollama provider selected', { model: this.model || 'not configured' });
      return this.isInitialized;
    }
    if (this.getProvider() === 'gemini') {
      openaiService.cancelActiveRequest('Gemini provider selected');
      this.model = process.env.GEMINI_MODEL || config.get('llm.gemini.model') || 'gemini-3.1-flash-lite';
      this.isInitialized = geminiService.initialize();
      return this.isInitialized;
    }
    this.model = process.env.OPENAI_MODEL || config.get('llm.openai.model') || 'gpt-4.1-mini';
    this.isInitialized = openaiService.initialize();
    return this.isInitialized;
  }

  cancelActiveRequest(reason = 'Request cancelled by user') {
    return this.getProvider() === 'gemini'
      ? geminiService.cancelActiveRequest(reason)
      : openaiService.cancelActiveRequest(reason);
  }

  async processImageWithSkill(imageBuffer, mimeType, activeSkill, sessionMemory = [], programmingLanguage = null) {
    if (this.getProvider() === 'ollama') {
      const startedAt = Date.now();
      const inspection = inspectImageBuffer(imageBuffer, mimeType);
      const result = await ollamaService.analyzeImage({
        base64: inspection.base64,
        prompt: this.formatImageInstruction(activeSkill, programmingLanguage),
        systemPrompt: promptLoader.getSkillPrompt(activeSkill, programmingLanguage) || ''
      });
      return { response: this.enforceProgrammingLanguage(result.text, programmingLanguage), metadata: {
        skill: activeSkill, programmingLanguage, processingTime: Date.now() - startedAt,
        requestId: ++this.requestCount, usedFallback: false, streamed: false, provider: 'ollama',
        model: result.model, isImageAnalysis: true, mimeType: inspection.mimeType, image: this.imageMetadata(inspection)
      } };
    }
    if (this.getProvider() === 'gemini') {
      return this.processImageWithGemini(imageBuffer, mimeType, activeSkill, programmingLanguage);
    }
    return this.processImageWithOpenAI(imageBuffer, mimeType, activeSkill, sessionMemory, programmingLanguage);
  }

  async processImageWithSkillStream(...args) {
    const onDelta = args[5];
    const result = await this.processImageWithSkill(...args.slice(0, 5));
    if (typeof onDelta === 'function') onDelta(result.response);
    return result;
  }

  async processTextWithSkill(text, activeSkill, sessionMemory = [], programmingLanguage = null) {
    if (this.getProvider() === 'ollama') throw new Error('Ollama text generation is not configured; select OpenAI.');
    if (this.getProvider() === 'gemini') return this.processTextWithGemini(text, activeSkill, sessionMemory, programmingLanguage, false);
    return this.processTextWithOpenAI(text, activeSkill, sessionMemory, programmingLanguage);
  }

  async processTextWithSkillStream(...args) {
    const onDelta = args[4];
    const result = await this.processTextWithSkill(...args.slice(0, 4));
    if (typeof onDelta === 'function') onDelta(result.response);
    return result;
  }

  async processTranscriptionWithIntelligentResponse(text, activeSkill, sessionMemory = [], programmingLanguage = null) {
    if (this.getProvider() === 'ollama') throw new Error('Ollama response generation is not configured. Local Whisper transcription remains available.');
    if (this.getProvider() === 'gemini') return this.processTextWithGemini(text, activeSkill, sessionMemory, programmingLanguage, true);
    return this.processTranscriptionWithOpenAI(text, activeSkill, sessionMemory, programmingLanguage);
  }

  async processTranscriptionWithIntelligentResponseStream(...args) {
    const onDelta = args[4];
    const result = await this.processTranscriptionWithIntelligentResponse(...args.slice(0, 4));
    if (typeof onDelta === 'function') onDelta(result.response);
    return result;
  }

  async processImageWithOpenAI(imageBuffer, mimeType, activeSkill, sessionMemory = [], programmingLanguage = null) {
    const startedAt = Date.now();
    const requestId = ++this.requestCount;
    try {
      const encodeStartedAt = Date.now();
      const inspection = inspectImageBuffer(imageBuffer, mimeType);
      const encodingDurationMs = Date.now() - encodeStartedAt;
      const result = await openaiService.createResponse({
        instructions: this.compactInstructions(activeSkill, programmingLanguage),
        purpose: 'screenshot-analysis',
        maxOutputTokens: config.get('llm.openai.maxOutputTokens'),
        input: [{ role: 'user', content: [
          { type: 'input_text', text: this.formatImageInstruction(activeSkill, programmingLanguage) },
          { type: 'input_image', image_url: `data:${inspection.mimeType};base64,${inspection.base64}`, detail: config.get('llm.openai.imageDetail') }
        ] }]
      });
      const metadata = this.responseMetadata(result, startedAt, requestId, activeSkill, programmingLanguage, {
        encodingDurationMs, isImageAnalysis: true, mimeType: inspection.mimeType, image: this.imageMetadata(inspection)
      });
      logger.info('OpenAI image analysis completed', metadata);
      return { response: this.enforceProgrammingLanguage(result.text, programmingLanguage), metadata };
    } catch (error) {
      this.errorCount++;
      logger.error('OpenAI image processing failed', { ...this.getErrorDetails(error), requestId, durationMs: Date.now() - startedAt });
      throw error;
    }
  }

  async processImageWithGemini(imageBuffer, mimeType, activeSkill, programmingLanguage = null) {
    const startedAt = Date.now();
    const requestId = ++this.requestCount;
    try {
      const encodeStartedAt = Date.now();
      const inspection = inspectImageBuffer(imageBuffer, mimeType);
      const encodingDurationMs = Date.now() - encodeStartedAt;
      const result = await geminiService.generate({
        purpose: 'screenshot-analysis',
        systemInstruction: this.compactInstructions(activeSkill, programmingLanguage),
        maxOutputTokens: config.get('llm.gemini.maxOutputTokens'),
        contents: [{ role: 'user', parts: [
          { text: this.formatImageInstruction(activeSkill, programmingLanguage) },
          { inlineData: { mimeType: inspection.mimeType, data: inspection.base64 } }
        ] }]
      });
      const metadata = this.providerResponseMetadata('gemini', geminiService.model, result, startedAt, requestId, activeSkill, programmingLanguage, {
        encodingDurationMs, isImageAnalysis: true, mimeType: inspection.mimeType, image: this.imageMetadata(inspection)
      });
      logger.info('Gemini image analysis completed', metadata);
      return { response: this.enforceProgrammingLanguage(result.text, programmingLanguage), metadata };
    } catch (error) {
      this.errorCount++;
      logger.error('Gemini image processing failed', { ...this.getErrorDetails(error), requestId, durationMs: Date.now() - startedAt });
      throw error;
    }
  }

  async processTextWithGemini(text, activeSkill, sessionMemory = [], programmingLanguage = null, transcription = false) {
    const cleanText = String(text || '').trim();
    if (!cleanText) throw new Error(transcription ? 'Transcription input is empty.' : 'Text input is empty.');
    const startedAt = Date.now();
    const requestId = ++this.requestCount;
    try {
      const result = await geminiService.generate({
        purpose: transcription ? 'voice-transcription-response' : 'text-conversation',
        systemInstruction: transcription ? this.getIntelligentTranscriptionPrompt(activeSkill, programmingLanguage) : this.compactInstructions(activeSkill, programmingLanguage),
        maxOutputTokens: config.get('llm.gemini.maxOutputTokens'),
        contents: this._buildGeminiTextInput(transcription ? cleanText : this.formatUserMessage(cleanText, activeSkill), sessionMemory)
      });
      return {
        response: this.enforceProgrammingLanguage(result.text, programmingLanguage),
        metadata: this.providerResponseMetadata('gemini', geminiService.model, result, startedAt, requestId, activeSkill, programmingLanguage, { isTranscriptionResponse: transcription })
      };
    } catch (error) {
      this.errorCount++;
      logger.error('Gemini text processing failed', { ...this.getErrorDetails(error), requestId, durationMs: Date.now() - startedAt });
      throw error;
    }
  }

  async processTextWithOpenAI(text, activeSkill, sessionMemory = [], programmingLanguage = null) {
    const cleanText = String(text || '').trim();
    if (!cleanText) throw new Error('Text input is empty.');
    return this._openAITextRequest({ text: this.formatUserMessage(cleanText, activeSkill), activeSkill, sessionMemory, programmingLanguage, purpose: 'text-conversation', transcription: false });
  }

  async processTranscriptionWithOpenAI(text, activeSkill, sessionMemory = [], programmingLanguage = null) {
    const cleanText = String(text || '').trim();
    if (!cleanText) throw new Error('Transcription input is empty.');
    return this._openAITextRequest({ text: cleanText, activeSkill, sessionMemory, programmingLanguage, purpose: 'voice-transcription-response', transcription: true });
  }

  async _openAITextRequest({ text, activeSkill, sessionMemory, programmingLanguage, purpose, transcription }) {
    const startedAt = Date.now();
    const requestId = ++this.requestCount;
    try {
      const result = await openaiService.createResponse({
        instructions: transcription ? this.getIntelligentTranscriptionPrompt(activeSkill, programmingLanguage) : this.compactInstructions(activeSkill, programmingLanguage),
        purpose, maxOutputTokens: config.get('llm.openai.maxOutputTokens'), input: this._buildOpenAITextInput(text, sessionMemory)
      });
      return { response: this.enforceProgrammingLanguage(result.text, programmingLanguage), metadata: this.responseMetadata(result, startedAt, requestId, activeSkill, programmingLanguage, { isTranscriptionResponse: transcription }) };
    } catch (error) {
      this.errorCount++;
      logger.error(`OpenAI ${purpose} failed`, { ...this.getErrorDetails(error), requestId, durationMs: Date.now() - startedAt });
      throw error;
    }
  }

  responseMetadata(result, startedAt, requestId, skill, programmingLanguage, extra = {}) {
    return this.providerResponseMetadata('openai', openaiService.model, result, startedAt, requestId, skill, programmingLanguage, extra);
  }

  providerResponseMetadata(provider, model, result, startedAt, requestId, skill, programmingLanguage, extra = {}) {
    return {
      skill, programmingLanguage, processingTime: Date.now() - startedAt, apiProcessingTime: result.durationMs,
      requestId, apiRequestId: result.apiRequestId, statusCode: result.statusCode, usage: result.usage,
      usedFallback: false, streamed: false, provider, model, ...extra
    };
  }

  _buildGeminiTextInput(text, sessionMemory = []) {
    const limit = Math.max(0, Number(process.env.GEMINI_HISTORY_MESSAGES) || 4);
    const contents = (Array.isArray(sessionMemory) ? sessionMemory : [])
      .filter((event) => event && event.role !== 'system' && typeof event.content === 'string' && event.content.trim())
      .slice(-limit)
      .map((event) => ({ role: event.role === 'model' || event.role === 'assistant' ? 'model' : 'user', parts: [{ text: event.content.trim() }] }));
    contents.push({ role: 'user', parts: [{ text: String(text).trim() }] });
    return contents;
  }

  _buildOpenAITextInput(text, sessionMemory = []) {
    const limit = Math.max(0, Number(process.env.OPENAI_HISTORY_MESSAGES) || 4);
    const history = (Array.isArray(sessionMemory) ? sessionMemory : [])
      .filter((event) => event && event.role !== 'system' && typeof event.content === 'string' && event.content.trim())
      .slice(-limit)
      .map((event) => ({ role: event.role === 'model' || event.role === 'assistant' ? 'assistant' : 'user', content: event.content.trim() }));
    history.push({ role: 'user', content: String(text).trim() });
    return history;
  }

  compactInstructions(activeSkill, programmingLanguage) {
    const skill = promptLoader.getSkillPrompt(activeSkill, programmingLanguage) || '';
    const language = programmingLanguage ? ` Use ${programmingLanguage} for all code.` : '';
    const practice = activeSkill === 'dsa' ? ' For coding problems include understanding, algorithm choice, implementation, time complexity, space complexity, and tests.' : '';
    return `${skill}\nBe concise, accurate, and directly useful.${language}${practice}`.trim();
  }

  formatImageInstruction(activeSkill, programmingLanguage) {
    const language = programmingLanguage ? ` Use only ${programmingLanguage} for code.` : '';
    return `Read the image carefully and solve the visible ${activeSkill} task.${language} For coding problems include understanding, algorithm selection, implementation, time and space complexity, and test cases.`;
  }

  formatUserMessage(text, activeSkill) { return `${activeSkill.toUpperCase()} request:\n${text}`; }
  getIntelligentTranscriptionPrompt(activeSkill, programmingLanguage) {
    const language = programmingLanguage ? ` Use only ${programmingLanguage} for code.` : '';
    return `Answer the transcribed ${activeSkill} question directly. Ignore filler and transcription noise.${language} For coding tasks include understanding, algorithm, implementation, complexity, and tests.`;
  }

  enforceProgrammingLanguage(text, programmingLanguage) {
    if (!text || !programmingLanguage) return text;
    const normalized = String(programmingLanguage).toLowerCase();
    const tag = { js: 'javascript', javascript: 'javascript', cpp: 'cpp', c: 'c', python: 'python', java: 'java' }[normalized] || normalized;
    return text.replace(/```([^\n]*)\n/g, (match, info) => info.trim().split(/\s+/)[0].toLowerCase() === tag ? match : `\`\`\`${tag}\n`).replace(/~~~([^\n]*)\n/g, `\`\`\`${tag}\n`);
  }

  imageMetadata(i) { return { mimeType: i.mimeType, bytes: i.bytes, width: i.width, height: i.height }; }

  analyzeError(error) {
    const message = String(error?.message || error || '').toLowerCase();
    const cause = String(error?.cause?.message || error?.cause || '').toLowerCase();
    const statusCode = Number(error?.status || error?.statusCode) || Number(message.match(/(?:http\s+|"code"\s*:\s*)(\d{3})/)?.[1]) || null;
    const result = (type, isNetworkError, suggestedAction) => ({ type, isNetworkError, suggestedAction, statusCode });
    if (error?.code === 'REQUEST_CANCELLED' || message.includes('cancelled by user') || message.includes('superseded')) return result('CANCELLED', false, 'Start a new request when ready');
    if (error?.code === 'REQUEST_TIMEOUT' || message.includes('timed out') || message.includes('aborterror')) return result('TIMEOUT_ERROR', true, 'Check network latency or submit a smaller image');
    const provider = this.getProvider();
    if (statusCode === 401 || statusCode === 403 || message.includes('api_key_invalid') || message.includes('invalid api key') ||
        message.includes('api key is not configured') || message.includes('set gemini_api_key') || message.includes('unauthorized')) {
      return result('AUTH_ERROR', false, provider === 'gemini' ? 'Set a valid GEMINI_API_KEY and restart' : 'Set a valid OPENAI_API_KEY and restart');
    }
    if (statusCode === 402 || message.includes('credit_balance') || message.includes('insufficient_quota') || message.includes('billing') || message.includes('credits')) return result('INSUFFICIENT_CREDITS', false, 'Check the selected provider quota or billing status');
    if (statusCode === 429 || message.includes('resource_exhausted') || message.includes('quota') || message.includes('rate limit')) return result('RATE_LIMIT_ERROR', false, provider === 'gemini' ? 'Wait for the Gemini free-tier quota window to reset' : 'Wait for the OpenAI rate-limit window to reset');
    if (statusCode === 404 || message.includes('model') && (message.includes('not found') || message.includes('not supported'))) return result('MODEL_ERROR', false, provider === 'gemini' ? 'Set GEMINI_MODEL to a model enabled for this API key' : 'Set OPENAI_MODEL to a model authorized for this project');
    if (statusCode === 400) return result('INVALID_REQUEST_ERROR', false, 'Check request fields, image type, and model image support');
    if (statusCode >= 500) return result('SERVICE_UNAVAILABLE', false, 'Try again after OpenAI service recovers');
    if (message.includes('fetch failed') || cause.includes('econn') || cause.includes('enotfound') || message.includes('network')) return result('NETWORK_ERROR', true, 'Check internet connection, firewall, proxy, or VPN');
    return result('UNKNOWN_ERROR', false, 'Review the structured application log for the original cause');
  }

  getErrorDetails(error) {
    const analysis = this.analyzeError(error);
    return { name: error?.name || 'Error', message: String(error?.message || error || 'Unknown error').slice(0, 1200), type: analysis.type,
      statusCode: analysis.statusCode, requestId: error?.request_id || error?.requestId || null, code: error?.code || null,
      cause: String(error?.cause?.message || error?.cause || '').slice(0, 500) || null, suggestedAction: analysis.suggestedAction };
  }

  formatActionableError(error, context = 'request') {
    const details = this.getErrorDetails(error);
    return `${context} failed: ${details.type}${details.statusCode ? ` (HTTP ${details.statusCode})` : ''}. ${details.suggestedAction}. ${details.message}`;
  }

  generateFallbackResponse(error, activeSkill) {
    const actual = error instanceof Error ? error : new Error(String(error || 'AI request failed'));
    return { response: this.formatActionableError(actual, 'AI analysis'), metadata: { skill: activeSkill, processingTime: 0, requestId: this.requestCount, usedFallback: true, error: this.getErrorDetails(actual) } };
  }

  async checkNetworkConnectivity() {
    const target = this.getProvider() === 'gemini'
      ? { host: 'generativelanguage.googleapis.com', port: 443, name: 'Gemini API Endpoint' }
      : { host: 'api.openai.com', port: 443, name: 'OpenAI API Endpoint' };
    try { await this.testNetworkConnection(target); return { timestamp: new Date().toISOString(), tests: [{ ...target, success: true, error: null }] }; }
    catch (error) { return { timestamp: new Date().toISOString(), tests: [{ ...target, success: false, error: error.message }] }; }
  }

  testNetworkConnection({ host, port }) {
    return new Promise((resolve, reject) => {
      const socket = new net.Socket();
      const timer = setTimeout(() => socket.destroy(new Error(`Connection timeout to ${host}:${port}`)), 5000);
      socket.once('connect', () => { clearTimeout(timer); socket.destroy(); resolve(true); });
      socket.once('error', (error) => { clearTimeout(timer); reject(new Error(`Connection failed to ${host}:${port}: ${error.message}`)); });
      socket.connect(port, host);
    });
  }

  async testConnection() {
    const startedAt = Date.now();
    if (this.getProvider() === 'ollama') return { success: this.isInitialized, provider: 'ollama', model: this.model };
    try {
      const provider = this.getProvider();
      const result = provider === 'gemini'
        ? await geminiService.generate({ purpose: 'connection-test', maxOutputTokens: 16, contents: 'Reply with exactly OK.' })
        : await openaiService.createResponse({ purpose: 'connection-test', maxOutputTokens: 16, input: 'Reply with exactly OK.' });
      return { success: true, provider, model: provider === 'gemini' ? geminiService.model : openaiService.model, response: result.text, latency: Date.now() - startedAt, requestId: result.apiRequestId };
    } catch (error) {
      const details = this.getErrorDetails(error);
      const provider = this.getProvider();
      return { success: false, provider, model: this.model, error: this.formatActionableError(error, `${provider === 'gemini' ? 'Gemini' : 'OpenAI'} connection test`), errorType: details.type, errorAnalysis: details, latency: Date.now() - startedAt };
    }
  }

  getStats() {
    const provider = this.getProvider();
    return { isInitialized: this.isInitialized, provider: this.getProvider(), model: this.model, requestCount: this.requestCount, errorCount: this.errorCount,
      successRate: this.requestCount ? ((this.requestCount - this.errorCount) / this.requestCount) * 100 : 0, streamingEnabled: false, maxRetries: 0,
      timeoutMs: config.get(`llm.${provider}.timeout`) || config.get('llm.timeout'),
      maxOutputTokens: config.get(`llm.${provider}.maxOutputTokens`) || null };
  }
}

module.exports = new LLMService();
