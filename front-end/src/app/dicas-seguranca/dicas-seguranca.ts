
import { Component } from '@angular/core';

interface Dica {
  titulo: string;
  categoria: string;
  descricao: string;
  recomendacao: string;
  icone: string;
}

@Component({
  selector: 'app-dicas-seguranca',
  standalone: true,
  templateUrl: './dicas-seguranca.html',
  styleUrl: './dicas-seguranca.css'
})
export class DicasSegurancaComponent {

  categoriaSelecionada = 'Todas';

  categorias = [
    'Todas',
    'Senhas',
    'Golpes',
    'Privacidade',
    'Redes Sociais',
    'Inteligência Artificial'
  ];

  dicas: Dica[] = [
    {
      titulo: 'Crie senhas fortes',
      categoria: 'Senhas',
      descricao: 'Senhas simples podem ser descobertas facilmente por pessoas mal-intencionadas.',
      recomendacao: 'Utilize frases-senha longas, misture caracteres e nunca compartilhe sua senha.',
      icone: '🔐'
    },
    {
      titulo: 'Cuidado com links suspeitos',
      categoria: 'Golpes',
      descricao: 'Mensagens prometendo prêmios e vantagens podem esconder tentativas de golpe.',
      recomendacao: 'Confira o endereço do site e não clique em links enviados por desconhecidos.',
      icone: '⚠️'
    },
    {
      titulo: 'Proteja seus dados pessoais',
      categoria: 'Privacidade',
      descricao: 'Informações como endereço, telefone e nome da escola precisam ser protegidas.',
      recomendacao: 'Compartilhe informações pessoais somente quando for necessário e com segurança.',
      icone: '🛡️'
    },
    {
      titulo: 'Pratique o respeito na internet',
      categoria: 'Redes Sociais',
      descricao: 'Ofensas e humilhações nas redes sociais também podem causar sofrimento.',
      recomendacao: 'Não participe de ataques virtuais. Denuncie e procure um adulto de confiança.',
      icone: '💙'
    },
    {
      titulo: 'Use a inteligência artificial com responsabilidade',
      categoria: 'Inteligência Artificial',
      descricao: 'Ferramentas de IA podem apresentar informações incorretas.',
      recomendacao: 'Confira as informações em fontes confiáveis e não compartilhe dados pessoais com a IA.',
      icone: '🤖'
    },
    {
      titulo: 'Ative a verificação em duas etapas',
      categoria: 'Senhas',
      descricao: 'Uma senha sozinha pode não ser suficiente para proteger uma conta.',
      recomendacao: 'Ative a autenticação em dois fatores sempre que o serviço oferecer essa opção.',
      icone: '🔑'
    }
  ];

  get dicasFiltradas(): Dica[] {
    if (this.categoriaSelecionada === 'Todas') {
      return this.dicas;
    }

    return this.dicas.filter(
      dica => dica.categoria === this.categoriaSelecionada
    );
  }

  selecionarCategoria(categoria: string): void {
    this.categoriaSelecionada = categoria;
  }
}
