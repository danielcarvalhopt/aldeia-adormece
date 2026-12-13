export const ROLES = [
  [
    "lobeco",
    "Lobeco",
    "lobos",
    "Todas as noites, acorda com a alcateia e escolhe um aldeão para devorar. Durante o dia, esconde a sua identidade.",
  ],
  [
    "lobo-alfa",
    "Lobo Alfa",
    "lobos",
    "Uma vez por partida, pode amaldiçoar a vítima da alcateia em vez de a matar. A vítima torna-se Lobo e conserva o seu poder.",
  ],
  [
    "lobo-judas",
    "Lobo Judas",
    "lobos",
    "Depois da alcateia, pode eliminar outro Lobo. Só vence se for o único sobrevivente, salvo se fizer parte do casal.",
  ],
  [
    "lobo-vermelho",
    "Lobo Vermelho",
    "lobos",
    "Faz uma segunda vítima por noite, enquanto nenhum Lobo tiver morrido. Não pode eliminar Lobos. Mínimo: 15 jogadores.",
  ],
  [
    "aldeao",
    "Aldeão",
    "aldeia",
    "Ouve, observa e desconfia. Descobre os Lobos e convence a aldeia a votar neles.",
  ],
  [
    "vidente",
    "Vidente",
    "aldeia",
    "A cada noite, descobre se um jogador é Lobo ou Aldeão. Não descobre o tipo de Lobo.",
  ],
  [
    "bebado",
    "Bêbado",
    "aldeia",
    "Vence sozinho se for o mais votado na primeira discussão diurna. Depois disso, joga como Aldeão. Se estiver apaixonado, o amor prevalece.",
  ],
  [
    "bruxa",
    "Bruxa",
    "aldeia",
    "Tem uma poção curativa e uma venenosa, cada uma utilizável uma vez. Pode usar ambas na mesma noite e curar-se a si própria. Não cura Lobos mortos pelo Judas.",
  ],
  [
    "cacador",
    "Caçador",
    "aldeia",
    "Quando morre, escolhe imediatamente outro jogador para levar consigo, sem discussão nem defesa.",
  ],
  [
    "careto",
    "Careto",
    "aldeia",
    "Uma vez por jogo, troca duas cartas, incluindo a sua se quiser. Renova os poderes, salvo os preliminares. Não pode jogar com o Menino Selvagem.",
  ],
  [
    "cupido",
    "Cupido",
    "aldeia",
    "Na primeira noite, une dois apaixonados. Se um morrer, o outro morre de desgosto. Só vencem se forem os dois últimos sobreviventes.",
  ],
  [
    "herdeira",
    "Herdeira",
    "aldeia",
    "Antes de revelar a carta de quem a aldeia eliminou, pode herdá-la e a informação dessa personagem. Não pode fazê-lo se for Lobo ou estiver apaixonada.",
  ],
  [
    "inquisidor",
    "Inquisidor",
    "aldeia",
    "Pode acusar uma vez: 1 alvo com 1 Lobo inicial; 2 alvos com 2–3 Lobos; 3 alvos com 4–5 Lobos. Tem de acertar em 1, 2 ou pelo menos 2, respetivamente. Se falhar, morre.",
  ],
  [
    "javali",
    "Javali",
    "aldeia",
    "Ao amanhecer, o narrador anuncia se existe um Lobo imediatamente ao seu lado, considerando apenas os jogadores vivos.",
  ],
  [
    "ladrao",
    "Ladrão",
    "aldeia",
    "No turno preliminar, vê as duas cartas que sobraram e pode ficar com uma. Se forem ambas Lobos, tem de trocar. Acrescentam-se duas cartas Aldeão ao baralho.",
  ],
  [
    "medium",
    "Médium",
    "aldeia",
    "A partir da segunda noite, recebe uma única letra da pessoa eliminada pela aldeia no dia anterior.",
  ],
  [
    "menina",
    "Menina",
    "aldeia",
    "Pode espreitar discretamente durante as ações dos Lobos. Se for vista, morre em vez da vítima escolhida.",
  ],
  [
    "menino-selvagem",
    "Menino Selvagem",
    "aldeia",
    "Escolhe um Modelo na primeira noite. Se o Modelo morrer, converte-se em Lobo. Não pode votar no Modelo enquanto for Aldeão. Vence se sobreviver.",
  ],
  [
    "policia",
    "Polícia",
    "aldeia",
    "Pode prender e dar imunidade, uma vez cada. O preso não fala nem vota no dia seguinte; o imune não pode ser votado. Pode escolher-se a si próprio.",
  ],
  [
    "raposa",
    "Raposa",
    "aldeia",
    "Investiga três vizinhos vivos, escolhendo o do meio. Descobre se há algum Lobo no trio. Se não houver, perde o poder.",
  ],
  [
    "ratazana",
    "Ratazana",
    "aldeia",
    "Se morrer de noite, infeta o primeiro Lobo à sua esquerda. Esse Lobo morre na noite seguinte, sem participar na caçada.",
  ],
].map(([id, name, team, description]) => ({
  id,
  name,
  team,
  description,
  image: `/assets/${id}.webp`,
}));
export const role = (id) => ROLES.find((r) => r.id === id);
export const wolfCount = (n) => (n < 12 ? 2 : n < 17 ? 3 : n < 21 ? 4 : 5);
export const MODES = [
  {
    id: "iniciante",
    name: "Iniciante",
    description: "O primeiro mistério",
    detail:
      "Lobecos, Aldeões e Vidente. A melhor maneira de conhecer a aldeia.",
  },
  {
    id: "normal",
    name: "Normal",
    description: "Segredos e feitiços",
    detail: "Junta a Bruxa, o Caçador, o Cupido e outras personagens à aldeia.",
  },
  {
    id: "avancada",
    name: "Avançada",
    description: "Ninguém é quem parece",
    detail:
      "Todas as personagens e os seus poderes. Para narradores experientes.",
  },
];
export const NORMAL = [
  "vidente",
  "bebado",
  "bruxa",
  "cacador",
  "cupido",
  "javali",
  "ladrao",
  "menina",
];
export const STEP_INFO = {
  ladrao: [
    "O Ladrão acorda.",
    "Mostra as duas cartas de reserva. Pode trocar de personagem; tem de o fazer se ambas forem Lobos.",
  ],
  "menino-selvagem": [
    "O Menino Selvagem acorda.",
    "Pede-lhe que escolha secretamente o seu Modelo.",
  ],
  javali: ["O Javali acorda.", "Reconhece o jogador e a sua posição à mesa."],
  menina: [
    "A Menina acorda.",
    "Reconhece a jogadora. Pode espreitar apenas quando os Lobos estiverem acordados.",
  ],
  cupido: [
    "O Cupido acorda.",
    "O Cupido escolhe duas pessoas no telemóvel. Cada apaixonado recebe o nome do seu par em segredo.",
  ],
  apaixonados: [
    "Os Apaixonados acordam.",
    "Reconhecem-se sem mostrar as suas cartas um ao outro.",
  ],
  alcateia: [
    "A alcateia acorda.",
    "Acompanha os votos em direto. Todos têm de escolher o mesmo alvo e confirmar. Para não devorar ninguém, todos escolhem «Não atacar» e confirmam.",
  ],
  alfa: [
    "Os Lobos voltam a adormecer.",
    "O Lobo Alfa decide na app. A vítima recebe a conversão em segredo quando concluíres a etapa.",
  ],
  "lobo-vermelho": [
    "O Lobo Vermelho acorda.",
    "Pode fazer outra vítima, se nenhum Lobo tiver morrido.",
  ],
  "lobo-judas": [
    "O Lobo Judas acorda.",
    "Pode escolher outro Lobo para eliminar.",
  ],
  cura: [
    "A Bruxa acorda.",
    "Indica as vítimas Aldeãs da alcateia. Pode usar a poção curativa numa delas, incluindo em si própria.",
  ],
  veneno: [
    "A Bruxa prepara a sua poção.",
    "Pode usar a poção venenosa para eliminar um jogador.",
  ],
  vidente: [
    "A Vidente acorda.",
    "Aguarda a escolha. A resposta fica disponível quando avançares. Se a Vidente estiver sem telemóvel, consulta a resposta em privado e indica-lhe apenas se é Lobo ou Aldeão.",
  ],
  raposa: [
    "A Raposa acorda.",
    "Escolhe o jogador do meio de um trio de vizinhos. Indica se há algum Lobo nesse grupo.",
  ],
  prisao: [
    "O Polícia acorda.",
    "Pode prender um jogador: não poderá falar nem votar no dia seguinte.",
  ],
  imunidade: [
    "O Polícia protege a aldeia.",
    "Pode dar imunidade a um jogador para a votação do dia seguinte.",
  ],
  inquisidor: [
    "O Inquisidor acorda.",
    "Pode acusar os seus suspeitos ou guardar o poder para outra noite.",
  ],
  careto: [
    "O Careto acorda.",
    "Pode trocar duas cartas. Avisa os jogadores para confirmarem as suas identidades de manhã.",
  ],
  medium: [
    "O Médium acorda.",
    "A pessoa eliminada pela aldeia no dia anterior envia uma letra pela app. O Médium recebe-a em segredo.",
  ],
  cacador: [
    "O Caçador dispara.",
    "O Caçador escolhe imediatamente um jogador para levar consigo.",
  ],
  sucessor: [
    "A Insígnia passa de mãos.",
    "O antigo portador escolhe um sucessor entre os sobreviventes.",
  ],
  herdeira: [
    "A Herdeira pode revelar-se.",
    "Antes de revelar a carta da vítima, pergunta se a Herdeira deseja herdá-la.",
  ],
};

export const POWER_LABELS = {
  alcateia: "Caçada da alcateia",
  alfa: "Maldição do Alfa",
  cura: "Poção curativa",
  veneno: "Poção venenosa",
  prisao: "Prisão",
  imunidade: "Imunidade",
  vidente: "Visão da Vidente",
  raposa: "Investigação da Raposa",
  cupido: "Laço dos apaixonados",
  careto: "Troca de cartas",
  inquisidor: "Acusação do Inquisidor",
  cacador: "Disparo do Caçador",
  herdeira: "Herança",
  ladrao: "Troca do Ladrão",
  "menino-selvagem": "Escolha do Modelo",
  "lobo-vermelho": "Caçada do Vermelho",
  "lobo-judas": "Ataque do Judas",
  javali: "Faro do Javali",
  menina: "Espiar os Lobos",
  medium: "Mensagem do Médium",
  ratazana: "Infeção da Ratazana",
  bebado: "Enganar a primeira votação",
  desgosto: "Morte de desgosto",
  aldeia: "Votação da aldeia",
  sucessor: "Sucessão da Insígnia",
  desempate: "Desempate pela Insígnia",
  badge: "Eleição da Insígnia",
  conversao: "Conversão em Lobo",
};
export const STEP_SCRIPT = {
  ladrao: {
    say: [
      "O Ladrão acorda. Observa as duas cartas que ficaram de parte.",
      "Podes trocar a tua carta por uma delas. Se forem ambas Lobos, tens de escolher uma.",
    ],
    close: "O Ladrão volta a adormecer.",
  },
  "menino-selvagem": {
    say: [
      "O Menino Selvagem acorda.",
      "Escolhe no telemóvel a pessoa que será o teu Modelo e confirma.",
    ],
    close: "O Menino Selvagem volta a adormecer.",
  },
  javali: {
    say: ["O Javali acorda. O narrador reconhece o teu lugar à mesa."],
    close: "O Javali volta a adormecer.",
  },
  menina: {
    say: [
      "A Menina acorda.",
      "Podes espreitar discretamente quando os Lobos estiverem acordados. Se fores vista, serás a vítima.",
    ],
    close: "A Menina volta a adormecer.",
  },
  cupido: {
    say: [
      "O Cupido acorda.",
      "Escolhe duas pessoas no telemóvel e confirma. Podes escolher-te a ti próprio.",
    ],
    close: "O Cupido volta a adormecer.",
  },
  apaixonados: {
    say: [
      "Os Apaixonados acordam. Consultem o nome do vosso par na app e confirmem.",
      "Não mostrem as cartas um ao outro. A partir de agora, os vossos destinos estão ligados.",
    ],
    close: "Os Apaixonados voltam a adormecer.",
  },
  alcateia: {
    say: [
      "A alcateia acorda. Todos os outros mantêm os olhos fechados.",
      "Lobos, escolham a vossa vítima nos telemóveis. Podem ver os votos uns dos outros e mudar de alvo.",
      "Quando todos concordarem, cada Lobo confirma o voto. A decisão só fica fechada quando todos tiverem confirmado.",
    ],
    close: "Os Lobos voltam a adormecer.",
  },
  alfa: {
    say: ["A aldeia continua a dormir."],
    close: "A aldeia mantém os olhos fechados.",
  },
  "lobo-vermelho": {
    say: [
      "O Lobo Vermelho acorda.",
      "Se ainda tens o teu poder, escolhe em silêncio outra vítima que não seja Lobo.",
    ],
    close: "O Lobo Vermelho volta a adormecer.",
  },
  "lobo-judas": {
    say: [
      "O Lobo Judas acorda.",
      "Se o desejares, escolhe outro Lobo para eliminar.",
    ],
    close: "O Lobo Judas volta a adormecer.",
  },
  cura: {
    say: [
      "A Bruxa acorda.",
      "Se ainda tens a poção curativa, podes salvar uma das vítimas da alcateia ou guardar a poção.",
    ],
    close: "A Bruxa mantém os olhos abertos.",
  },
  veneno: {
    say: [
      "Bruxa, se ainda tens a poção venenosa, podes escolher uma pessoa para eliminar ou guardar a poção.",
    ],
    close: "A Bruxa volta a adormecer.",
  },
  vidente: {
    say: [
      "A Vidente acorda.",
      "Escolhe quem queres investigar. Quando eu avançar, podes consultar em privado se é Lobo ou Aldeão.",
    ],
    close: "A Vidente volta a adormecer.",
  },
  raposa: {
    say: [
      "A Raposa acorda.",
      "Se ainda tens o teu poder, escolhe no telemóvel a pessoa do meio de três vizinhos. Receberás o resultado em segredo.",
    ],
    close: "A Raposa volta a adormecer.",
  },
  prisao: {
    say: [
      "O Polícia acorda.",
      "Se ainda tens o poder de prender, podes escolher alguém que não poderá falar nem votar no próximo dia.",
    ],
    close: "O Polícia mantém os olhos abertos.",
  },
  imunidade: {
    say: [
      "Polícia, se ainda podes dar imunidade, escolhe quem não poderá ser votado no próximo dia.",
    ],
    close: "O Polícia volta a adormecer.",
  },
  inquisidor: {
    say: [
      "O Inquisidor acorda.",
      "Se quiseres usar o teu poder, indica os teus suspeitos. Podes guardar a tua acusação para outra noite.",
    ],
    close: "O Inquisidor volta a adormecer.",
  },
  careto: {
    say: [
      "O Careto acorda.",
      "Se ainda tens o teu poder, podes indicar duas cartas para trocar.",
    ],
    close: "O Careto volta a adormecer.",
  },
  medium: {
    say: [
      "O Médium acorda.",
      "A pessoa eliminada pela aldeia no dia anterior pode enviar uma única letra na app. O Médium recebe-a em segredo.",
    ],
    close: "O Médium volta a adormecer.",
  },
  cacador: {
    say: [
      "O Caçador foi eliminado e tem direito ao seu último disparo.",
      "Escolhe e confirma no teu telemóvel quem levas contigo. Não há discussão nem defesa.",
    ],
    close:
      "O disparo ficou confirmado. A aldeia aguarda que eu anuncie o resultado.",
  },
  sucessor: {
    say: [
      "O portador da Insígnia foi eliminado.",
      "Escolhe quem deve receber a Insígnia entre os sobreviventes.",
    ],
    close: "A Insígnia foi entregue ao sucessor.",
  },
  herdeira: {
    say: [
      "Antes de revelar a carta de quem foi eliminado: a Herdeira deseja revelar-se e herdar essa personagem?",
    ],
    close: "A aldeia pode agora conhecer a identidade da pessoa eliminada.",
  },
};
