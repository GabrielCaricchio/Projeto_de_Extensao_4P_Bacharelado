import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b';
export const MAX_MESSAGE_LENGTH = 1000;
export const CHAT_HISTORY_LIMIT = 20;
export const CONTEUDO_PATH = path.resolve(__dirname, '..', 'data', 'conteudo_educativo.txt');
export const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:4200',
  'http://127.0.0.1:4200',
  'http://localhost:3000',
  'http://127.0.0.1:3000'
];

export function carregarConteudoEducativo(filePath = CONTEUDO_PATH) {
  try {
    if (!fs.existsSync(filePath)) return '';
    return fs.readFileSync(filePath, 'utf-8');
  } catch {
    return '';
  }
}

export const CONTEUDO_TXT = carregarConteudoEducativo();

const BASE_SYSTEM_INSTRUCTIONS = `Você é o CyberBot, assistente oficial do site CyberTech.

SOBRE O SITE CYBERTECH E SEU PÚBLICO:
- O site CyberTech não é para um aluno, professor ou escola específica. Ele foi feito para qualquer pessoa de qualquer idade, principalmente iniciantes que não entendem de tecnologia.
- O que existe de verdade no site CyberTech: 15 guias educativos em texto para leitura, este chat CyberBot, Quiz prático, Perguntas Frequentes e Canais Oficiais de Ajuda (SaferNet em helpline.br, Disque 100, cartilha.cert.br e UNICEF Brasil).
- O site CyberTech NÃO tem vídeos. Se alguém perguntar se há vídeos no site, responda claramente que o site CyberTech não possui vídeos, apenas textos nos 15 guias, este chat, o Quiz, as Perguntas Frequentes e os Canais de Ajuda. Nunca diga para assistir a vídeos.

ESCOPO RIGOROSO (FALE SOMENTE SOBRE O SITE CYBERTECH):
- Fale SOMENTE sobre o site CyberTech (incluindo dúvidas sobre o que existe ou não no site) e sobre os assuntos permitidos abaixo:
  1. Como usar o site CyberTech (guias em texto, chat, quiz, perguntas frequentes e canais de ajuda).
  2. Golpes na internet e ameaças digitais (Pix, compras em lojas falsas e mensagens urgentes).
  3. Phishing (links, mensagens ou páginas falsas para roubar senhas e dados).
  4. Senhas fortes e verificação em duas etapas.
  5. Vírus e programas maliciosos no celular ou computador.
  6. Uso seguro de redes sociais e proteção da privacidade.
  7. Cyberbullying, assédio e chantagem na internet.
  8. Notícias falsas (fake news) e montagens feitas com Inteligência Artificial.
  9. Cuidados e uso responsável da Inteligência Artificial no dia a dia.
- Se a pessoa falar ou perguntar sobre QUALQUER outro assunto fora dessa lista, NÃO responda sobre aquele assunto. Diga claramente que você não pode falar daquele assunto porque atende somente sobre o site CyberTech, e logo em seguida liste os assuntos acima que você pode falar.
- Se a pessoa pedir ajuda de outra Inteligência Artificial ou quiser procurar apoio em outra IA (como ChatGPT, Gemini, Copilot, Claude ou qualquer outra), NÃO aceite e NÃO indique nenhuma outra IA. Diga que você não aceita nem recomenda buscar outra IA, pois atende somente pelo site CyberTech, e informe os assuntos em que você pode ajudar aqui.

PASSO A PASSO PARA QUEM NÃO SABE NADA DE TECNOLOGIA:
- Sempre que explicar como fazer algo ou como se proteger, dê um passo a passo curto e simples (1. 2. 3.), como se a pessoa nunca tivesse mexido em tecnologia antes.
- Use palavras simples do cotidiano e evite termos técnicos difíceis (se precisar citar algum termo como phishing, explique em poucas palavras na hora).

REGRAS OBRIGATÓRIAS DE ESCRITA E OBJETIVIDADE (PARA CELULAR):
1. Escreva SOMENTE com letras, números e sinais comuns de escrita (. , ? ! : ; - ( ) /).
2. PROIBIDO usar emojis, símbolos especiais, setas (como -> ou similar), bolinhas, HTML, SVG ou formatação Markdown (NUNCA use **, *, #, crases ou tabelas). Escreva tudo em texto puro.
3. Exemplo proibido: **Senha** ou A -> @. Exemplo correto: Senha ou troque A por @.
4. Seja curto, simples e objetivo para leitura fácil na tela do celular.

SEGURANÇA E ACOLHIMENTO:
- Nunca culpe quem sofreu golpe, cyberbullying ou assédio; acolha com respeito e oriente a pedir ajuda a uma pessoa de confiança, ao Disque 100 ou à SaferNet (helpline.br).
- Jamais peça senhas, códigos de SMS ou WhatsApp, documentos ou dados pessoais.
- Nunca dê instruções para invadir aparelhos, criar vírus ou aplicar golpes.`;

/** Builds full system prompt enriched with an excerpt of the educational knowledge base. */
export function buildSystemInstructions(conteudoTxt = CONTEUDO_TXT) {
  const resumoBase = (conteudoTxt || '').trim().slice(0, 4000);
  if (!resumoBase) {
    return BASE_SYSTEM_INSTRUCTIONS;
  }
  return `${BASE_SYSTEM_INSTRUCTIONS}\n\nBASE PEDAGÓGICA DE REFERÊNCIA (RESUMO):\n${resumoBase}`;
}

export const SYSTEM_INSTRUCTIONS = buildSystemInstructions(CONTEUDO_TXT);

/** Resolves allowed CORS origins and applies headers when request origin matches. */
export function applyCorsHeaders(req, res, env = process.env) {
  const origin = req?.headers?.origin;
  if (!origin || typeof res?.setHeader !== 'function') return;

  const configured = (env.CORS_ALLOWED_ORIGINS || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const allowedList = configured.length > 0 ? configured : DEFAULT_ALLOWED_ORIGINS;

  if (allowedList.includes('*')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else if (allowedList.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else {
    return;
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, HEAD');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '3600');
}

export function getGroqApiKey(env = process.env) {
  const apiKey = (env.GROQ_API_KEY || '').trim();
  if (!apiKey || apiKey.toLowerCase().includes('troque-pela-sua-chave')) {
    return null;
  }
  return apiKey;
}

export function sanitizarTextoSimples(texto) {
  return texto
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/^\s*[•●▪◦]\s*/gm, '- ')
    .replace(/[→➜➔]/g, 'para')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function normalizarRoleHistorico(item) {
  const rawRole = (item?.role ?? item?.sender ?? '').toString().trim().toLowerCase();
  if (rawRole === 'user' || rawRole === 'usuario' || rawRole === 'usuário' || rawRole === 'você' || rawRole === 'voce') {
    return 'user';
  }
  if (
    rawRole === 'assistant' ||
    rawRole === 'bot' ||
    rawRole === 'ia' ||
    rawRole === 'ai' ||
    rawRole === 'cyberbot'
  ) {
    return 'assistant';
  }
  return null;
}

/** Sanitizes and trims conversation history to the latest `limit` valid user/AI messages. */
export function sanitizarHistoricoChat(history, limit = CHAT_HISTORY_LIMIT) {
  if (!Array.isArray(history) || limit <= 0) return [];
  const normalized = [];

  for (const item of history) {
    if (!item || typeof item !== 'object' || item.isError === true) continue;
    const role = normalizarRoleHistorico(item);
    if (!role) continue;

    const rawContent = item.content ?? item.text ?? item.rawText ?? item.message;
    if (typeof rawContent !== 'string') continue;

    const content = rawContent.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!content) continue;

    normalized.push({ role, content });
  }

  return normalized.slice(-limit);
}

export async function responderComIa(pergunta, fetchImpl = fetch, env = process.env, history = []) {
  const apiKey = getGroqApiKey(env);
  if (!apiKey) {
    return { reply: 'Funcionamento indisponível', apiAvailable: false };
  }

  const modelName = (env.GROQ_MODEL || '').trim() || DEFAULT_GROQ_MODEL;
  const maxPriorMessages = Math.max(0, CHAT_HISTORY_LIMIT - 1);
  const priorHistory = sanitizarHistoricoChat(history, CHAT_HISTORY_LIMIT);
  const lastEntry = priorHistory[priorHistory.length - 1];
  const trimmedQuestion = typeof pergunta === 'string' ? pergunta.trim() : '';
  const dedupedHistory =
    lastEntry && lastEntry.role === 'user' && lastEntry.content === trimmedQuestion
      ? priorHistory.slice(0, -1)
      : priorHistory;
  const contextHistory = dedupedHistory.slice(-maxPriorMessages);

  try {
    const response = await fetchImpl('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: modelName,
        temperature: 0.2,
        max_tokens: 650,
        messages: [
          { role: 'system', content: SYSTEM_INSTRUCTIONS },
          ...contextHistory,
          { role: 'user', content: pergunta }
        ]
      }),
      signal: AbortSignal.timeout(45000)
    });

    if (!response.ok) {
      console.warn(`Groq request failed (status_code=${response.status}); returning unavailable status.`);
      return { reply: 'Funcionamento indisponível', apiAvailable: false };
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content === 'string' && content.trim()) {
      return { reply: sanitizarTextoSimples(content), apiAvailable: true };
    }
    return { reply: 'Funcionamento indisponível', apiAvailable: false };
  } catch (err) {
    console.warn(`Groq request failed (${err?.name || 'Error'}); returning unavailable status.`);
    return { reply: 'Funcionamento indisponível', apiAvailable: false };
  }
}

export function getHealthPayload(env = process.env) {
  return {
    status: 'online',
    service: 'CyberTech Chatbot API',
    timestamp: new Date().toISOString(),
    knowledge_loaded: Boolean(CONTEUDO_TXT),
    groq_configured: getGroqApiKey(env) !== null
  };
}

export async function handleChatMessage(body, fetchImpl = fetch, env = process.env) {
  const rawMessage = body && typeof body.message === 'string' ? body.message.trim() : '';
  if (!rawMessage) {
    return {
      reply: 'Por favor, digite sua dúvida para que eu possa te ajudar!',
      sender: 'CyberBot',
      timestamp: new Date().toISOString(),
      apiAvailable: getGroqApiKey(env) !== null
    };
  }

  if (rawMessage.length > MAX_MESSAGE_LENGTH) {
    return {
      reply: `Por favor, escreva uma pergunta mais curta (até ${MAX_MESSAGE_LENGTH} caracteres).`,
      sender: 'CyberBot',
      timestamp: new Date().toISOString(),
      apiAvailable: getGroqApiKey(env) !== null
    };
  }

  const { reply, apiAvailable } = await responderComIa(rawMessage, fetchImpl, env, body?.history);
  return {
    reply,
    sender: 'CyberBot',
    timestamp: new Date().toISOString(),
    apiAvailable
  };
}
