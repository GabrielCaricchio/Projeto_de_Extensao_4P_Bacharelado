export interface FaqItem {
  id: string;
  question: string;
  answerHtml: string;
  answerPlain: string;
}

export interface HelpChannel {
  id: string;
  name: string;
  url: string;
  description: string;
  actionLabel: string;
  iconType: 'chat' | 'alert' | 'phone' | 'book';
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'O que é cibersegurança e cultura digital para estudantes e escolas?',
    answerHtml:
      'Cultura digital nas escolas é o aprendizado de utilizar a tecnologia, as redes e a inteligência artificial com consciência crítica, ética, responsabilidade e empatia. Cibersegurança, nesse contexto, não é um assunto complexo para programadores avançados: é o conjunto de hábitos diários que ensina estudantes a proteger suas contas, criar senhas fortes, identificar situações perigosas e saber a quem recorrer quando algo der errado.',
    answerPlain:
      'Cultura digital nas escolas é o aprendizado de utilizar a tecnologia, as redes e a inteligência artificial com consciência crítica, ética, responsabilidade e empatia. Cibersegurança é o conjunto de hábitos diários que ensina a proteger contas, criar senhas fortes, identificar situações perigosas e saber a quem recorrer.'
  },
  {
    id: 'faq-2',
    question: 'Como saber se uma mensagem, promoção ou Pix é golpe?',
    answerHtml:
      'Fique atento a três sinais clássicos de fraude: <strong>urgência extrema</strong> ("faça agora ou perderá o acesso"), <strong>promessas milagrosas</strong> (descontos de 90%, moedas grátis de jogos ou dinheiro fácil) e <strong>pedidos de códigos de verificação</strong> recebidos por SMS. Antes de fazer qualquer Pix, confira atentamente o nome e dados do titular na tela de confirmação. Na dúvida, converse com um adulto antes de qualquer pagamento.',
    answerPlain:
      'Fique atento a três sinais clássicos de fraude: urgência extrema, promessas milagrosas e pedidos de códigos de verificação recebidos por SMS. Antes de fazer qualquer Pix, confira o nome e dados do titular na tela de confirmação. Na dúvida, converse com um adulto antes de pagar.'
  },
  {
    id: 'faq-3',
    question: 'O que fazer ao presenciar ou sofrer cyberbullying na internet?',
    answerHtml:
      '1. <strong>Não revide</strong>: responder com outra agressão só aumenta a violência.<br>2. <strong>Guarde provas</strong>: tire capturas de tela (prints) mostrando nomes de perfis, datas e horários.<br>3. <strong>Bloqueie e denuncie</strong> o agressor na própria rede social.<br>4. <strong>Avise um adulto de confiança</strong> e a direção da escola.<br>5. <strong>Se você é testemunha</strong>: não curta nem repasse a humilhação; apoie o colega no privado. Lembre-se: a vítima nunca é culpada pelo ataque.',
    answerPlain:
      '1. Não revide. 2. Guarde provas tirando capturas de tela com data e horário. 3. Bloqueie e denuncie o agressor na plataforma. 4. Avise um adulto de confiança e a escola. 5. Se for testemunha, não curta nem repasse; apoie a vítima. A vítima nunca tem culpa.'
  },
  {
    id: 'faq-4',
    question: 'Como usar Inteligência Artificial (ChatGPT, Gemini) nos estudos de forma ética?',
    answerHtml:
      'Use a IA como uma <strong>tutora particular</strong>: peça para ela explicar conceitos difíceis com analogias simples, sugerir exercícios de fixação ou ajudar a montar um cronograma de estudos. O que NÃO fazer: copiar e colar textos inteiros entregando como se fossem seus (isso é plágio e impede você de aprender). Lembre-se também de que a IA pode "alucinar" (inventar fatos errados), então sempre confira os dados em livros didáticos.',
    answerPlain:
      'Use a IA como tutora particular para explicar conceitos difíceis, sugerir exercícios ou montar cronogramas de estudo. Não copie e cole textos prontos como se fossem seus, pois isso é plágio, e sempre confira os dados em fontes confiáveis.'
  },
  {
    id: 'faq-5',
    question: 'Como criar senhas realmente fortes e o que é verificação em duas etapas (MFA)?',
    answerHtml:
      'Em vez de palavras curtas, crie <strong>frases-senha</strong> com mais de 14 caracteres (exemplo: <em>MeuCachorroBobAdoraPipoca2026!</em>). A verificação em duas etapas (MFA ou 2FA) adiciona uma segunda fechadura à sua conta: além da senha, é exigido um código gerado no seu celular por um aplicativo autenticador. Mesmo se um golpista adivinhar sua senha, ele não conseguirá entrar sem esse segundo fator.',
    answerPlain:
      'Crie frases-senha com mais de 14 caracteres e ative a verificação em duas etapas (MFA). Ela adiciona uma segunda fechadura à conta exigindo um código temporário além da senha.'
  },
  {
    id: 'faq-6',
    question: 'Como identificar se uma notícia, foto ou vídeo é fake news criada com IA?',
    answerHtml:
      'Desconfie de títulos alarmistas que provocam medo ou indignação exagerados. Pesquise a notícia em mais de um portal jornalístico independente: acontecimentos reais importantes são noticiados por múltiplos veículos. Em fotos e vídeos gerados por IA, repare em detalhes não naturais (mãos com dedos a mais, letras sem sentido em placas, olhares fixos e vozes com respiração metálica). Na dúvida, <strong>não compartilhe</strong>.',
    answerPlain:
      'Desconfie de títulos alarmistas, pesquise a notícia em mais de um portal confiável e observe detalhes estranhos em fotos ou vídeos. Na dúvida, não compartilhe.'
  }
];

export const HELP_CHANNELS: HelpChannel[] = [
  {
    id: 'helpline-safernet',
    name: 'Helpline SaferNet',
    url: 'https://new.safernet.org.br/helpline',
    description:
      'Canal gratuito e sigiloso de escuta psicológica para tirar dúvidas sobre convivência, privacidade, vazamento de imagens e bem-estar nas redes.',
    actionLabel: 'Acessar Helpline Oficial',
    iconType: 'chat'
  },
  {
    id: 'denuncias-safernet',
    name: 'Denúncias SaferNet',
    url: 'https://new.safernet.org.br/denuncie',
    description:
      'Central nacional para registrar denúncias anônimas de crimes cibernéticos contra crianças e adolescentes, racismo, ódio e apologia a crimes.',
    actionLabel: 'Registrar Denúncia Anônima',
    iconType: 'alert'
  },
  {
    id: 'disque-100',
    name: 'Disque 100',
    url: 'https://www.gov.br/mdh/pt-br/ondh',
    description:
      'Disque Direitos Humanos: serviço público federal gratuito disponível 24 horas por dia para denunciar qualquer violação de direitos infantojuvenis.',
    actionLabel: 'Ligue 100 (Ligação Gratuita)',
    iconType: 'phone'
  },
  {
    id: 'cartilha-cert',
    name: 'Cartilha CERT.br',
    url: 'https://cartilha.cert.br/',
    description:
      'Guia oficial brasileiro elaborado pelo NIC.br com orientações didáticas sobre segurança para internet, proteção de contas, fraudes e IA.',
    actionLabel: 'Ler Cartilha Completa',
    iconType: 'book'
  }
];
