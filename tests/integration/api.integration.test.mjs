import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import chatHandler from '../../api/chat.mjs';
import healthHandler from '../../api/health.mjs';
import { server } from '../../scripts/local-server.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');
const DIST_INDEX = path.join(ROOT_DIR, 'front-end', 'dist', 'front-end', 'browser', 'index.html');

function createMockResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    ended: false,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      this.ended = true;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    }
  };
}

test('Vercel serverless /api/health handler supports GET, HEAD and rejects POST', () => {
  const getRes = createMockResponse();
  healthHandler({ method: 'GET' }, getRes);
  assert.equal(getRes.statusCode, 200);
  assert.equal(getRes.body.status, 'online');
  assert.equal(getRes.body.knowledge_loaded, true);

  const headRes = createMockResponse();
  healthHandler({ method: 'HEAD' }, headRes);
  assert.equal(headRes.statusCode, 200);
  assert.equal(headRes.ended, true);

  const postRes = createMockResponse();
  healthHandler({ method: 'POST' }, postRes);
  assert.equal(postRes.statusCode, 405);
  assert.equal(postRes.headers.allow, 'GET, HEAD');
});

test('Vercel serverless /api/chat handler handles OPTIONS, method check, string JSON and validation', async () => {
  const optRes = createMockResponse();
  await chatHandler({ method: 'OPTIONS' }, optRes);
  assert.equal(optRes.statusCode, 204);
  assert.equal(optRes.headers.allow, 'POST, OPTIONS');

  const getRes = createMockResponse();
  await chatHandler({ method: 'GET' }, getRes);
  assert.equal(getRes.statusCode, 405);

  const emptyRes = createMockResponse();
  await chatHandler({ method: 'POST', body: JSON.stringify({ message: '   ' }) }, emptyRes);
  assert.equal(emptyRes.statusCode, 200);
  assert.equal(emptyRes.body.sender, 'CyberBot');
  assert.match(emptyRes.body.reply, /digite sua dúvida/i);
});

test('HTTP server integration: /health, /api/health, /api/chat, 404, 405 and frontend SPA route', async (t) => {
  const prevKey = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    if (prevKey !== undefined) process.env.GROQ_API_KEY = prevKey;
    await new Promise((resolve) => server.close(resolve));
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  // 1. /health e /api/health
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const healthJson = await healthRes.json();
  assert.equal(healthJson.status, 'online');
  assert.equal(healthJson.groq_configured, false);

  const legacyHealth = await fetch(`${baseUrl}/health`);
  assert.equal(legacyHealth.status, 200);

  // 2. OPTIONS, CORS & 405 em /api/chat
  const optionsRes = await fetch(`${baseUrl}/api/chat`, {
    method: 'OPTIONS',
    headers: { Origin: 'http://localhost:4200' }
  });
  assert.equal(optionsRes.status, 204);
  assert.equal(optionsRes.headers.get('access-control-allow-origin'), 'http://localhost:4200');
  assert.equal(optionsRes.headers.get('x-content-type-options'), null);

  const wrongMethod = await fetch(`${baseUrl}/api/chat`, { method: 'GET' });
  assert.equal(wrongMethod.status, 405);

  // 2b. Mensagem acima do limite retorna orientacao segura
  const longMsgRes = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:4200' },
    body: JSON.stringify({ message: 'x'.repeat(1001) })
  });
  assert.equal(longMsgRes.status, 200);
  assert.equal(longMsgRes.headers.get('access-control-allow-origin'), 'http://localhost:4200');
  const longMsgJson = await longMsgRes.json();
  assert.match(longMsgJson.reply, /1000 caracteres/i);

  // 3. POST /api/chat sem chave retorna indisponibilidade segura
  const chatRes = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'O que é phishing?' })
  });
  assert.equal(chatRes.status, 200);
  const chatJson = await chatRes.json();
  assert.equal(chatJson.sender, 'CyberBot');
  assert.equal(chatJson.apiAvailable, false);
  assert.equal(chatJson.reply, 'Funcionamento indisponível');

  // 4. Rota de API desconhecida retorna 404 JSON
  const missingApi = await fetch(`${baseUrl}/api/nao-existe`);
  assert.equal(missingApi.status, 404);

  // 5. Rota principal, HEAD e fallback SPA servem index.html quando build existe
  const homeRes = await fetch(`${baseUrl}/`);
  const headHome = await fetch(`${baseUrl}/`, { method: 'HEAD' });
  if (fs.existsSync(DIST_INDEX)) {
    assert.equal(homeRes.status, 200);
    assert.equal(headHome.status, 200);
    assert.match(homeRes.headers.get('content-type') || '', /text\/html/);
    const html = await homeRes.text();
    assert.match(html, /CyberTech/i);

    const spaMateriais = await fetch(`${baseUrl}/materiais`);
    assert.equal(spaMateriais.status, 200);
    const spaFallback = await fetch(`${baseUrl}/guia-qualquer`);
    assert.equal(spaFallback.status, 200);
  } else {
    assert.equal(homeRes.status, 503);
    assert.equal(headHome.status, 503);
  }
});
