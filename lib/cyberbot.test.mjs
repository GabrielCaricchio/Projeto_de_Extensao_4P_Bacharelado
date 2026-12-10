import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getGroqApiKey,
  getHealthPayload,
  handleChatMessage,
  sanitizarTextoSimples
} from './cyberbot.mjs';

test('sanitizarTextoSimples strips markdown bold, headings, arrows, and emojis', () => {
  const input = '### Passo 1\nUse **Senha** segura `123` A → @ 😊\n• Item';
  const result = sanitizarTextoSimples(input);
  assert.equal(result, 'Passo 1\nUse Senha segura 123 A para @\n- Item');
});

test('getGroqApiKey rejects empty and placeholder keys', () => {
  assert.equal(getGroqApiKey({}), null);
  assert.equal(getGroqApiKey({ GROQ_API_KEY: 'troque-pela-sua-chave-aqui' }), null);
  assert.equal(getGroqApiKey({ GROQ_API_KEY: 'gsk_valid_key' }), 'gsk_valid_key');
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
  const health = getHealthPayload({});
  assert.equal(health.status, 'online');
  assert.equal(health.service, 'CyberTech Chatbot API');
  assert.equal(health.knowledge_loaded, true);
  assert.equal(health.groq_configured, false);
});
