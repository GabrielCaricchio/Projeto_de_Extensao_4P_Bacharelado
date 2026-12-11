import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  CHAT_HISTORY_LIMIT,
  CONTEUDO_PATH,
  CONTEUDO_TXT,
  DEFAULT_GROQ_MODEL,
  MAX_MESSAGE_LENGTH,
  applyCorsHeaders,
  buildSystemInstructions,
  getGroqApiKey,
  getHealthPayload,
  handleChatMessage,
  responderComIa,
  sanitizarHistoricoChat,
  sanitizarTextoSimples
} from './cyberbot.mjs';

test('educational content file exists under data/ and is loaded into system instructions', () => {
  assert.match(CONTEUDO_PATH, /data[\\/]+conteudo_educativo\.txt$/);
  assert.equal(fs.existsSync(CONTEUDO_PATH), true);
  assert.ok(CONTEUDO_TXT.length > 500);

  const instructions = buildSystemInstructions('Tema 01: Golpes Digitais e Pix');
  assert.match(instructions, /CyberBot/);
  assert.match(instructions, /Tema 01: Golpes Digitais e Pix/);
});

test('sanitizarTextoSimples strips markdown bold, headings, arrows, and emojis', () => {
  const input = '### Passo 1\nUse **Senha** segura `123` A → @ 😊\n• Item';
  const result = sanitizarTextoSimples(input);
  assert.equal(result, 'Passo 1\nUse Senha segura 123 A para @\n- Item');
});

test('sanitizarTextoSimples collapses extra blank lines and underscores', () => {
  const input = '__Importante__\n\n\n\nLinha 1 ➜ Linha 2   \n';
  const result = sanitizarTextoSimples(input);
  assert.equal(result, 'Importante\n\nLinha 1 para Linha 2');
});

test('getGroqApiKey rejects empty, whitespace, and placeholder keys', () => {
  assert.equal(getGroqApiKey({}), null);
  assert.equal(getGroqApiKey({ GROQ_API_KEY: '   ' }), null);
  assert.equal(getGroqApiKey({ GROQ_API_KEY: 'troque-pela-sua-chave-aqui' }), null);
  assert.equal(getGroqApiKey({ GROQ_API_KEY: '  gsk_valid_key  ' }), 'gsk_valid_key');
});

test('responderComIa forwards custom model/key and returns sanitized response', async () => {
  let capturedUrl = '';
  let capturedOptions = null;

  const mockFetch = async (url, options) => {
    capturedUrl = url;
    capturedOptions = options;
    return {
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Use **MFA** hoje.' } }]
      })
    };
  };

  const result = await responderComIa('O que é MFA?', mockFetch, {
    GROQ_API_KEY: 'gsk_custom_key',
    GROQ_MODEL: 'llama-test-model'
  });

  assert.equal(capturedUrl, 'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(capturedOptions.method, 'POST');
  assert.equal(capturedOptions.headers.Authorization, 'Bearer gsk_custom_key');
  const parsedBody = JSON.parse(capturedOptions.body);
  assert.equal(parsedBody.model, 'llama-test-model');
  assert.equal(result.apiAvailable, true);
  assert.equal(result.reply, 'Use MFA hoje.');
});

test('responderComIa handles HTTP failure, empty choice, and network errors gracefully', async () => {
  const httpFail = async () => ({ ok: false, status: 500 });
  const emptyFail = async () => ({ ok: true, json: async () => ({ choices: [] }) });
  const throwFail = async () => {
    throw new Error('network down');
  };

  for (const mock of [httpFail, emptyFail, throwFail]) {
    const res = await responderComIa('Oi', mock, { GROQ_API_KEY: 'gsk_key' });
    assert.equal(res.apiAvailable, false);
    assert.equal(res.reply, 'Funcionamento indisponível');
  }
  assert.equal(DEFAULT_GROQ_MODEL, 'openai/gpt-oss-120b');
});

test('handleChatMessage validates empty and oversized messages and handles missing key', async () => {
  const emptyRes = await handleChatMessage({ message: '   ' }, fetch, {});
  assert.equal(emptyRes.sender, 'CyberBot');
  assert.equal(emptyRes.apiAvailable, false);
  assert.match(emptyRes.reply, /digite sua dúvida/i);

  const oversized = 'a'.repeat(MAX_MESSAGE_LENGTH + 1);
  const longRes = await handleChatMessage({ message: oversized }, fetch, { GROQ_API_KEY: 'gsk_key' });
  assert.equal(longRes.sender, 'CyberBot');
  assert.equal(longRes.apiAvailable, true);
  assert.match(longRes.reply, /1000 caracteres/i);

  const noKeyRes = await handleChatMessage({ message: 'Como criar senha?' }, fetch, {});
  assert.equal(noKeyRes.reply, 'Funcionamento indisponível');
  assert.equal(noKeyRes.apiAvailable, false);
});

test('handleChatMessage returns sanitized reply when Groq API responds', async () => {
  const mockFetch = async () => ({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: '1. Use **frase longa** A → @ 🔒' } }]
    })
  });

  const res = await handleChatMessage(
    { message: 'Como criar senha?' },
    mockFetch,
    { GROQ_API_KEY: 'gsk_test_123' }
  );

  assert.equal(res.apiAvailable, true);
  assert.equal(res.reply, '1. Use frase longa A para @');
});

test('sanitizarHistoricoChat identifies user and AI messages and keeps only the last 20 messages', () => {
  assert.equal(CHAT_HISTORY_LIMIT, 20);

  const rawHistory = [];
  for (let i = 1; i <= 24; i++) {
    rawHistory.push({
      sender: i % 2 === 1 ? 'user' : 'assistant',
      text: `Mensagem ${i}`
    });
  }
  rawHistory.push({ sender: 'ia', content: 'Mensagem 25' });
  rawHistory.push({ sender: 'assistant', content: 'Funcionamento indisponível', isError: true });
  rawHistory.push({ sender: 'unknown', content: 'Ignorar' });
  rawHistory.push({ sender: 'user', content: '   ' });

  const sanitized = sanitizarHistoricoChat(rawHistory);
  assert.equal(sanitized.length, 20);
  assert.deepEqual(sanitized[0], { role: 'assistant', content: 'Mensagem 6' });
  assert.deepEqual(sanitized[19], { role: 'assistant', content: 'Mensagem 25' });
});

test('handleChatMessage forwards up to 20 conversation messages (19 history + current) with roles to Groq', async () => {
  let capturedBody = null;
  const mockFetch = async (_url, options) => {
    capturedBody = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Resposta com contexto.' } }]
      })
    };
  };

  const history = Array.from({ length: 22 }, (_, idx) => ({
    sender: idx % 2 === 0 ? 'user' : 'assistant',
    content: `Turno ${idx + 1}`
  }));

  const res = await handleChatMessage(
    { message: 'Pergunta atual', history },
    mockFetch,
    { GROQ_API_KEY: 'gsk_history_key' }
  );

  assert.equal(res.apiAvailable, true);
  assert.equal(res.reply, 'Resposta com contexto.');
  // 1 system prompt + 19 history messages + 1 current user message = 21 total messages (20 conversation messages)
  assert.equal(capturedBody.messages.length, 21);
  assert.equal(capturedBody.messages[0].role, 'system');
  assert.deepEqual(capturedBody.messages[1], { role: 'assistant', content: 'Turno 4' });
  assert.deepEqual(capturedBody.messages[19], { role: 'assistant', content: 'Turno 22' });
  assert.deepEqual(capturedBody.messages[20], { role: 'user', content: 'Pergunta atual' });
});

test('applyCorsHeaders sets CORS headers only for allowed origins', () => {
  const makeRes = () => {
    const headers = {};
    return {
      headers,
      setHeader(k, v) {
        headers[k.toLowerCase()] = v;
      }
    };
  };

  const allowedRes = makeRes();
  applyCorsHeaders({ headers: { origin: 'http://localhost:4200' } }, allowedRes, {});
  assert.equal(allowedRes.headers['access-control-allow-origin'], 'http://localhost:4200');
  assert.equal(allowedRes.headers['vary'], 'Origin');
  assert.match(allowedRes.headers['access-control-allow-methods'], /POST/);

  const customRes = makeRes();
  applyCorsHeaders(
    { headers: { origin: 'https://cybertech4p.vercel.app' } },
    customRes,
    { CORS_ALLOWED_ORIGINS: 'https://cybertech4p.vercel.app' }
  );
  assert.equal(customRes.headers['access-control-allow-origin'], 'https://cybertech4p.vercel.app');

  const blockedRes = makeRes();
  applyCorsHeaders({ headers: { origin: 'https://evil.example.com' } }, blockedRes, {});
  assert.equal(blockedRes.headers['access-control-allow-origin'], undefined);
});

test('getHealthPayload returns expected health structure', () => {
  const healthUnconfigured = getHealthPayload({});
  assert.equal(healthUnconfigured.status, 'online');
  assert.equal(healthUnconfigured.service, 'CyberTech Chatbot API');
  assert.equal(healthUnconfigured.knowledge_loaded, true);
  assert.equal(healthUnconfigured.groq_configured, false);

  const healthConfigured = getHealthPayload({ GROQ_API_KEY: 'gsk_test_ok' });
  assert.equal(healthConfigured.groq_configured, true);
});
