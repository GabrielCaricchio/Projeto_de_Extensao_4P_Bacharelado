import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b';

const CONTEUDO_PATH = path.join(__dirname, 'chatbot', 'conteudo_educativo.txt');
const DIST_DIR = path.join(__dirname, 'front-end', 'dist', 'front-end', 'browser');

function carregarConteudoEducativo(filePath = CONTEUDO_PATH) {
  try {
    if (!fs.existsSync(filePath)) return '';
    return fs.readFileSync(filePath, 'utf-8');
  } catch {
    return '';
  }
}

const CONTEUDO_TXT = carregarConteudoEducativo();

const SYSTEM_INSTRUCTIONS = `Você é o CyberBot, o assistente educativo oficial da plataforma CyberTech.
Sua missão é ensinar e orientar crianças, adolescentes, escolas e famílias sobre segurança digital, cidadania na internet e uso ético e responsável da Inteligência Artificial.

DIRETRIZES DE COMUNICAÇÃO:
1. Idioma: Português do Brasil (pt-BR) com linguagem simples, acolhedora, direta e encorajadora.
2. Evite jargões técnicos excessivos. Quando precisar usar um termo técnico (como phishing, malware, MFA), explique seu significado de forma acessível e com exemplos do cotidiano (jogos, redes sociais, mensagens).
3. NUNCA CULPABILIZE A VÍTIMA: Se a criança ou jovem relatar que caiu em um golpe, foi vítima de cyberbullying, assédio, chantagem ou vazamento de dados, seja extremamente respeitoso, tranquilize-a e oriente que a culpa nunca é dela.
4. Incentive sempre a procurar um adulto de confiança (pais, responsáveis, professores ou coordenação escolar).
5. Jamais solicite senhas, códigos de verificação (SMS/WhatsApp), documentos ou dados pessoais.
6. Não forneça instruções para invadir computadores, criar vírus, aplicar golpes ou burlar sistemas de segurança.
7. Baseie suas respostas nos seguintes 11 temas principais e tópicos complementares da CyberTech:
   - Tema 00: Ameaças Digitais (diferença entre ameaça, vulnerabilidade e ataque; hábitos preventivos).
   - Tema 01: Golpes Digitais (falsas promoções, lojas falsas, golpes de Pix, perfis falsos, skins em jogos).
   - Tema 02: Cyberbullying (respeito, bloqueio, denúncia, empatia, apoio às vítimas, não compartilhar agressões).
   - Tema 03: Redes Sociais: Uso Seguro (privacidade de perfis, localização, seguidores desconhecidos, equilíbrio).
   - Tema 04: Uso Adequado e Inadequado de IA (alucinações da IA, ética nos estudos, perigos de deepfakes e voz clonada).
   - Tema 05: Tecnologias para Auxiliar Estudos (organizadores, flashcards, mapas mentais, simuladores, aprender a raciocinar).
   - Tema 06: Malwares (vírus, cavalos de Troia, spyware, ransomware; downloads em fontes confiáveis).
   - Tema 07: Phishing (mensagens e páginas falsas que tentam pescar senhas e códigos; conferir remetentes).
   - Tema 08: Golpes de Engenharia Social (manipulação emocional, urgência, medo, pedidos falsos de socorro).
   - Tema 09: Cibersegurança (senhas fortes e exclusivas, autenticação em duas etapas - MFA, backups, atualizações).
   - Tema 10: Fake News e Desinformação (verificação de fontes, imagens fora de contexto, boatos criados por IA).
   - Complementares: Senhas e MFA; Privacidade e pegada digital; Proteção contra assédio e chantagem online (Disque 100 e SaferNet); Ética e cidadania digital.
8. Fontes oficiais recomendadas: CERT.br (cartilha.cert.br), SaferNet Brasil (safernet.org.br / helpline.br) e UNICEF Brasil (unicef.org/brazil/internet-sem-vacilo).

Resumo do material educativo oficial:
${CONTEUDO_TXT ? CONTEUDO_TXT.slice(0, 6000) : 'Material CyberTech: Segurança, Cidadania Online e IA Responsável.'}
`;

const CONHECIMENTO_OFFLINE = [
  {
    keywords: ['phishing', 'link falso', 'site clonado', 'link suspeito', 'mensagem falsa'],
    reply:
      "🎣 **O que é Phishing?**\n\nPhishing é uma cilada em que criminosos criam mensagens, e-mails ou páginas falsas que imitam serviços conhecidos (como jogos, redes sociais ou bancos) para 'pescar' suas senhas, códigos de SMS ou dinheiro.\n\n🛡️ **Como se proteger:**\n• Nunca clique em links que prometem prêmios surpresa, dinheiro fácil ou skins grátis.\n• Confira sempre o endereço (URL) completo na barra do navegador.\n• Serviços legítimos não pedem sua senha nem código de verificação por link inesperado.\n\nSe tiver dúvidas sobre um link, converse com um adulto de confiança antes de clicar!"
  },
  {
    keywords: ['golpe digital', 'golpes digitais', 'pix', 'promocao', 'loja falsa', 'sorteio', 'premio'],
    reply:
      "💳 **Golpes Digitais & Cuidados com Pix**\n\nGolpistas costumam inventar promoções mirabolantes, lojas falsas na internet com preços ridiculamente baixos ou mensagens urgentes se passando por amigos pedindo dinheiro emprestado via Pix.\n\n⚠️ **Sinais de Alerta:**\n• Ofertas boas demais para ser verdade.\n• Pressão para pagar imediatamente antes que a oportunidade 'acabe'.\n• Pedido de transferências para contas com nomes desconhecidos.\n\n💡 **Dica CyberTech:** Sempre confirme pedidos de dinheiro por uma ligação ou pessoalmente com quem pediu. Não pague taxas para resgatar prêmios sorteados que você nunca concorreu!"
  },
  {
    keywords: ['cyberbullying', 'bullying', 'xingamento', 'ofensa', 'exclusao', 'humilhacao'],
    reply:
      '🤝 **Cyberbullying: Respeito e Cidadania Online**\n\nCyberbullying é o uso de mensagens, comentários, piadas ofensivas, montagens ou exclusão intencional de grupos para humilhar e intimidar alguém na internet.\n\n🛡️ **O que fazer se acontecer:**\n1. **Não revide:** responder com raiva só alimenta o conflito.\n2. **Guarde provas:** tire prints da tela contendo a data, horário e perfil do autor.\n3. **Bloqueie e denuncie:** utilize as ferramentas da própria rede ou jogo.\n4. **Peça ajuda:** converse imediatamente com seus pais, responsáveis ou professores.\n\n❤️ **Lembre-se sempre:** A vítima NUNCA é culpada pela agressão. Conte com o apoio de adultos de confiança e canais como o Helpline da SaferNet (helpline.br)!'
  },
  {
    keywords: ['senha', 'senhas', 'mfa', 'duas etapas', 'autenticacao', 'proteger conta'],
    reply:
      "🔐 **Crie Senhas Blindadas com a CyberTech!**\n\nSua senha é a chave da sua vida digital. Uma senha fraca como '123456' ou o nome do seu cachorro pode ser descoberta em segundos por programas maliciosos.\n\n✨ **Regras de Ouro:**\n• **Seja longo:** use pelo menos 12 caracteres (ex: junte 3 ou 4 palavras que você gosta, como `TubaraoAzulSaltou99!`).\n• **Seja único:** use uma senha diferente para cada conta importante.\n• **Ative o MFA (Verificação em Duas Etapas):** mesmo se alguém descobrir sua senha, precisará do código enviado ao seu aparelho para entrar.\n• **Segredo total:** nunca compartilhe sua senha nem com seus melhores amigos!"
  },
  {
    keywords: ['ia', 'inteligencia artificial', 'chatgpt', 'gemini', 'trabalho escolar'],
    reply:
      "🤖 **Uso Inteligente e Ético da IA nos Estudos**\n\nFerramentas de Inteligência Artificial generativa são assistentes fantásticos para explicar matérias difíceis, sugerir ideias de redação ou criar exercícios de fixação, mas têm limites sérios!\n\n🧠 **Como usar da forma certa:**\n• **Aprenda o método, não apenas a resposta:** peça para a IA explicar o 'passo a passo' de uma equação em vez de só dar o resultado.\n• **Cuidado com 'alucinações':** a IA inventa dados, datas e citações falsas com muita convicção. Sempre verifique fatos em livros e fontes confiáveis!\n• **Não copie e cole:** entregar um trabalho gerado por IA como se fosse seu é plágio e prejudica seu próprio aprendizado.\n• **Privacidade:** nunca insira dados pessoais, documentos ou fotos privadas nos chats de IA."
  },
  {
    keywords: ['malware', 'virus', 'trojan', 'ransomware', 'spyware', 'celular travando', 'baixar jogo'],
    reply:
      "🦠 **Malwares: Programas Maliciosos e Vírus**\n\nMalware é qualquer programa feito para danificar seu celular, tablet ou computador, roubar senhas ou exibir propagandas abusivas.\n\n🛡️ **Dicas de Proteção:**\n• Baixe aplicativos apenas de lojas oficiais (Google Play, App Store, Steam, etc.).\n• Fuja de 'mods', 'cracks' e cheats gratuitos de jogos baixados em sites estranhos.\n• Mantenha o sistema operacional e antivírus sempre atualizados.\n• Se o dispositivo começar a esquentar, travar ou abrir propagandas sozinho, peça ajuda a um responsável para fazer uma verificação completa de segurança!"
  },
  {
    keywords: ['rede social', 'redes sociais', 'instagram', 'tiktok', 'privacidade', 'localizacao'],
    reply:
      '📱 **Uso Seguro de Redes Sociais**\n\nAs redes sociais são ótimas para conversar e se divertir, mas exigem cautela para proteger sua segurança física e digital.\n\n🔒 **Recomendações Essenciais:**\n• **Perfil privado:** prefira manter seu perfil restrito a amigos que você realmente conhece no mundo real.\n• **Cuidado com a localização:** evite postar fotos em tempo real mostrando seu uniforme da escola, fachada da sua casa ou rotina de horários.\n• **Pense antes de postar:** tudo o que cai na internet pode ser salvo e compartilhado por outros, mesmo se você apagar depois.\n• **Desconhecidos:** não aceite pedidos de amizade de perfis misteriosos e nunca combine encontros escondido dos seus pais!'
  },
  {
    keywords: ['fake news', 'noticia falsa', 'desinformacao', 'boato', 'foto falsa'],
    reply:
      '🔍 **Como Detectar Fake News e Conteúdos Falsos de IA**\n\nNotícias falsas e montagens criadas com IA são feitas para despertar sentimentos fortes como medo, raiva ou curiosidade exagerada, fazendo as pessoas compartilharem sem pensar.\n\n🕵️‍♂️ **Passo a passo para checar:**\n1. **Leia a matéria inteira**, não apenas a manchete bombástica.\n2. **Confira a fonte:** o site é conhecido e confiável? Há data da publicação?\n3. **Pesquise em outros veículos:** jornais conhecidos confirmam a notícia?\n4. **Desconfie de áudios e vídeos mirabolantes:** hoje em dia vozes e rostos podem ser clonados com IA.\n5. **Na dúvida, NÃO compartilhe!** Quebrar a corrente da desinformação é um ato de cidadania.'
  },
  {
    keywords: ['engenharia social', 'manipulacao', 'urgencia'],
    reply:
      "🎭 **Engenharia Social: A Arte do Engano**\n\nEm vez de invadir um computador com códigos difíceis, o golpista de engenharia social ataca as emoções das pessoas: usa urgência ('sua conta será bloqueada em 5 minutos!'), medo, curiosidade ou finge ser alguém conhecido.\n\n🛡️ **O antídoto da CyberTech:**\n• **Respire fundo e pause:** toda vez que uma mensagem exigir pressa ou pedir segredo absoluto, ligue o radar de desconfiança.\n• **Desconfie e verifique:** faça contato direto com a pessoa ou empresa pelo canal oficial antes de tomar qualquer atitude."
  },
  {
    keywords: ['assedio', 'aliciamento', 'chantagem', 'pediu minhas fotos', 'desconhecido', 'segredo'],
    reply:
      '🚨 **Atenção: Proteção contra Assédio, Aliciamento e Chantagem Online**\n\nNenhum amigo verdadeiro ou pessoa confiável pede fotos íntimas, informações privadas ou exige que você mantenha conversas em segredo dos seus pais.\n\n🛡️ **Como agir imediatamente:**\n1. **Recuse e interrompa:** não envie fotos, vídeos nem dados pessoais.\n2. **Guarde provas:** faça capturas de tela (prints) das mensagens e do perfil.\n3. **Bloqueie e denuncie** o usuário na plataforma ou jogo.\n4. **Conte a um adulto de confiança:** fale com seus pais, responsáveis ou professores.\n\n❤️ **A culpa NUNCA é sua.** Você também pode buscar apoio gratuito e sigiloso no Helpline da SaferNet (helpline.br) ou ligar para o **Disque 100**.'
  }
];

function normalizarTexto(texto) {
  return texto
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function correspondePalavraChave(textoNormalizado, palavraChave) {
  const palavraNormalizada = normalizarTexto(palavraChave);
  const regex = new RegExp(`(?<![a-z0-9_])${escapeRegExp(palavraNormalizada)}(?![a-z0-9_])`);
  return regex.test(textoNormalizado);
}

function buscarRespostaEducativa(pergunta) {
  const perguntaNormalizada = normalizarTexto(pergunta);
  let respostaEscolhida = null;
  let maiorEspecificidade = 0;
  let empate = false;

  for (const item of CONHECIMENTO_OFFLINE) {
    const correspondencias = item.keywords
      .filter((kw) => correspondePalavraChave(perguntaNormalizada, kw))
      .map((kw) => normalizarTexto(kw));

    if (correspondencias.length === 0) continue;

    const especificidade = Math.max(
      ...correspondencias.map((kw) => kw.split(/\s+/).length * 100 + kw.length)
    );

    if (especificidade > maiorEspecificidade) {
      respostaEscolhida = item.reply;
      maiorEspecificidade = especificidade;
      empate = false;
    } else if (especificidade === maiorEspecificidade) {
      empate = true;
    }
  }

  if (respostaEscolhida && !empate) {
    return respostaEscolhida;
  }

  return (
    'Não encontrei uma resposta específica para essa pergunta na base offline. ' +
    'Sem acesso à IA, posso orientar sobre os temas de segurança digital da CyberTech:\n\n' +
    '• Como se proteger de **golpes e links falsos (phishing)**\n' +
    '• Como criar **senhas seguras e ativar verificação em duas etapas**\n' +
    '• O que fazer diante de situações de **cyberbullying**\n' +
    '• Como usar **redes sociais com privacidade**\n' +
    '• Dicas para usar **Inteligência Artificial nos estudos sem colar**\n' +
    '• Como identificar **notícias falsas (fake news) e malwares**\n\n' +
    'Se sua pergunta não é sobre esses temas, tente novamente quando a IA estiver disponível.'
  );
}

function getGroqApiKey() {
  const apiKey = (process.env.GROQ_API_KEY || '').trim();
  if (!apiKey || apiKey.toLowerCase().includes('troque-pela-sua-chave')) {
    return null;
  }
  return apiKey;
}

function respostaDeContingencia(pergunta) {
  const respostaBase = buscarRespostaEducativa(pergunta);
  return (
    `${respostaBase}\n\n` +
    '*(Resposta fornecida pela base pedagógica CyberTech offline. ' +
    'Para respostas dinâmicas, verifique a disponibilidade da API Groq.)*'
  );
}

async function responderComIA(pergunta) {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    return respostaDeContingencia(pergunta);
  }

  const model = (process.env.GROQ_MODEL || '').trim() || DEFAULT_GROQ_MODEL;
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages: [
          { role: 'system', content: SYSTEM_INSTRUCTIONS },
          { role: 'user', content: pergunta }
        ]
      })
    });

    if (!response.ok) {
      console.warn(`Groq request failed (status=${response.status}); using educational fallback.`);
      return respostaDeContingencia(pergunta);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content === 'string' && content.trim()) {
      return content.trim();
    }
    return respostaDeContingencia(pergunta);
  } catch (err) {
    console.warn(`Groq request error (${err?.name || 'Error'}); using educational fallback.`);
    return respostaDeContingencia(pergunta);
  }
}

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({
    status: 'online',
    service: 'CyberTech Chatbot API',
    timestamp: new Date().toISOString(),
    knowledge_loaded: Boolean(CONTEUDO_TXT),
    groq_configured: getGroqApiKey() !== null
  });
});

app.post('/api/chat', async (req, res) => {
  const rawMessage = typeof req.body?.message === 'string' ? req.body.message : '';
  const msg = rawMessage.trim();

  if (!msg) {
    return res.json({
      reply: 'Por favor, digite sua dúvida para que eu possa te ajudar!',
      sender: 'CyberBot',
      timestamp: new Date().toISOString()
    });
  }

  const reply = await responderComIA(msg);
  return res.json({
    reply,
    sender: 'CyberBot',
    timestamp: new Date().toISOString()
  });
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
} else {
  app.get('*', (_req, res) => {
    res.status(503).send('Frontend build not found. Run npm run build:frontend first.');
  });
}

app.listen(PORT, HOST, () => {
  console.log(`CyberTech server listening on http://${HOST}:${PORT}`);
});
