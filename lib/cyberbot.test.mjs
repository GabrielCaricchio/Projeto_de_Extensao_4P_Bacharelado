import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GROQ_MODEL,
  getGroqApiKey,
  getHealthPayload,
  handleChatMessage,
  responderComIa,
  sanitizarTextoSimples
} from './cyberbot.mjs';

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

test('handleChatMessage validates empty message and handles missing key', async () => {
  const emptyRes = await handleChatMessage({ message: '   ' }, fetch, {});
  assert.equal(emptyRes.sender, 'CyberBot');
  assert.equal(emptyRes.apiAvailable, false);
  assert.match(emptyRes.reply, /digite sua dúvida/i);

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

test('getHealthPayload returns expected health structure', () => {
  const healthUnconfigured = getHealthPayload({});
  assert.equal(healthUnconfigured.status, 'online');
  assert.equal(healthUnconfigured.service, 'CyberTech Chatbot API');
  assert.equal(healthUnconfigured.knowledge_loaded, true);
  assert.equal(healthUnconfigured.groq_configured, false);

  const healthConfigured = getHealthPayload({ GROQ_API_KEY: 'gsk_test_ok' });
  assert.equal(healthConfigured.groq_configured, true);
});
