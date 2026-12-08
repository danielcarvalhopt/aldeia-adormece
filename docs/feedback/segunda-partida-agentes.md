# Segunda partida — relatório e feedback dos dez agentes

**Resultado verificado: sem vencedores.** A partida chegou ao fim no Dia 5, com zero vivos e nove eliminados. Hugo votou em si próprio, foi eliminado com dois votos e disparou sobre Eva. A app apresentou «A aldeia ficou em silêncio.»; a exportação confirma `complete: true` e `winner: {"team": "nenhuma", "ids": []}`. A morte do último Lobeco não deu a vitória à Aldeia neste desfecho.

Sala **186343**, «A Aldeia dos Dez Agentes», modo **Normal**, 8 de dezembro de 2026. O registo oficial vai das 00:31:43 às 00:50:33 UTC/Lisboa: aproximadamente 18 min 50 s. Contém 150 registos de decisão aceites pela app, incluindo operações do narrador, seis votações e cinco noites.

## Método e alcance da observação

Participaram dez agentes de jogo: um Narrador e nove jogadores novos, com contextos isolados. Um coordenador técnico operou a app real no browser e transmitiu os estados ao Narrador. O Narrador recolheu decisões dos agentes e devolveu os alvos e votos para registo; os resultados foram confirmados na interface e depois conferidos no JSON exportado.

Cada jogador recebeu apenas o próprio papel, informação privada permitida e o estado público. Os Lobecos conheceram o parceiro. Os papéis dos mortos e as causas de morte não foram divulgados publicamente pelo Narrador durante a partida. Todos os vivos falaram antes de cada votação; a partir do Dia 2 houve respostas às perguntas, e os dois candidatos tiveram defesa antes do desempate. Os votos definitivos foram recolhidos sem divulgar escolhas alheias. Os agentes puderam mudar de opinião ou mentir no debate; o Narrador não validou reivindicações de papéis.

Os nove jogadores receberam **estado narrado, sem acesso visual à UI**. O feedback deles, recolhido individualmente depois de conhecerem todo o desfecho, é conceptual. O Narrador inspecionou as capturas locais de votação, amanhecer e resultado, além das observações operacionais do coordenador. A vista observada é a do narrador; não foi avaliada uma sessão de jogador no telemóvel. A recorrência abaixo conta estes agentes, não utilizadores humanos de um estudo de usabilidade.

O JSON oficial declara que não inclui a conversa presencial. Neste relatório, votos e poderes vêm da exportação; falas, blefes, intenções e motivos vêm das respostas dos agentes. Em particular, as «visões» de Eva foram declarações inventadas, nunca investigações registadas pela app.

## Papéis e percurso

| Jogador | Papel real | Eliminação | Ação ou momento relevante |
|---|---|---|---|
| Alice | Bruxa | Noite 2, alcateia | Salvou Clara na N1; conservou o veneno, que nunca foi usado. |
| Bruno | Lobeco | Dia 2, desempate | Atacou Clara e Alice com Eva; perdeu por 5–2 contra Hugo. |
| Clara | Aldeão | Dia 3, votação | Foi salva e investigada na N1; morreu após uma falsa acusação de Eva. |
| Diogo | Vidente | Dia 1, votação | Soube «Clara é Aldeão.» e escolheu guardar o resultado. |
| Eva | Lobeco | Dia 5, disparo do Caçador | Sustentou um blefe de Vidente; optou por não atacar na N5. |
| Filipe | Aldeão | Noite 4, alcateia | Mudou o voto no desempate; acreditou depois na falsa visão de Eva. |
| Graça | Aldeão | Dia 4, votação | Acreditou na acusação a Clara e tornou-se o alvo da falsa visão seguinte. |
| Hugo | Caçador | Dia 5, votação | Reivindicou o papel no D2; auto-votou e eliminou Eva com o disparo. |
| Inês | Aldeão | Noite 3, alcateia | Pressionou Bruno; mudou o voto no desempate devido ao risco do Caçador. |

## Cronologia completa

| Fase | Decisões e resultado efetivo | Vivos no fim |
|---|---|---:|
| Noite 1 | Bruno e Eva escolheram Clara independentemente. Alice curou-a e guardou o veneno. Diogo investigou Clara: «Clara é Aldeão.». Amanhecer sem vítimas. | 9 |
| Dia 1 | Declarações cautelosas e semelhantes, sem acusações nominais nem revelações. Diogo guardou o resultado; Alice guardou a cura em segredo. Diogo foi eliminado com 4 votos, contra Eva 2, Bruno 2 e Filipe 1. | 8 |
| Noite 2 | Bruno e Eva escolheram Alice, que votara Eva. A cura já estava gasta. Alice pôde decidir o veneno mesmo sendo vítima pendente e escolheu guardá-lo; morreu no amanhecer. Diogo já estava indisponível. | 7 |
| Dia 2, voto inicial | Debate sobre a concentração de votos em Diogo e critérios aplicados de forma desigual. Bruno e Hugo empataram com 2 votos; Inês, Clara e Eva tiveram 1 cada. A app abriu repetição limitada a Bruno/Hugo. | 7 |
| Dia 2, desempate | Hugo reivindicou Caçador. Filipe e Inês mudaram para Bruno pelo risco de uma segunda morte. Bruno foi eliminado por 5–2; apenas ele e Eva votaram Hugo. | 6 |
| Noite 3 | Eva escolheu Inês, que pressionara Bruno, evitando o risco do Caçador reivindicado por Hugo. Inês morreu. As etapas de Alice e Diogo continuaram no guião, com indisponibilidade tratada em privado. | 5 |
| Dia 3 | Eva fingiu Vidente: Alice inocente na N1, Filipe inocente na N2 e Clara Lobeco na N3. Clara negou e reivindicou Aldeã. Após perguntas e respostas, Filipe, Graça e Hugo aceitaram o peso da alegada visão. Clara foi eliminada por 4–1. | 4 |
| Noite 4 | Eva matou Filipe. Explicou em privado que assim preservava Graça como próximo alvo do blefe e evitava tanto o Caçador como contradizer a alegada inocência de Filipe. | 3 |
| Dia 4 | Eva inventou uma visão de Graça como Lobeco. Graça negou e reconheceu o erro de ter acreditado na visão anterior. Hugo voltou a acreditar em Eva. Graça foi eliminada por 2–1. A app continuou com Eva e Hugo: o disparo do Caçador ainda podia alterar o resultado. | 2 |
| Noite 5 | Eva escolheu não atacar, opção permitida e registada, para evitar o disparo de Hugo. Amanhecer sem vítimas. | 2 |
| Dia 5 | Eva confessou ser o último Lobeco e propôs reconhecer um impasse. Hugo não anunciou antecipadamente o voto. Nas escolhas definitivas, ambos votaram Hugo; ele escolheu o auto-voto para acionar o disparo. Após ser eliminado, disparou sobre Eva. A app encerrou sem vencedores. | 0 |

### Todos os votos

«—» significa que o jogador já estava eliminado. O auto-voto de Hugo foi permitido pela app e escolhido pelo próprio agente.

| Jogador | D1 | D2 inicial | D2 desempate | D3 | D4 | D5 |
|---|---|---|---|---|---|---|
| Alice | Eva | — | — | — | — | — |
| Bruno | Diogo | Inês | Hugo | — | — | — |
| Clara | Diogo | Bruno | Bruno | Eva | — | — |
| Diogo | Bruno | — | — | — | — | — |
| Eva | Filipe | Clara | Hugo | Clara | Graça | Hugo |
| Filipe | Diogo | Hugo | Bruno | Clara | — | — |
| Graça | Eva | Bruno | Bruno | Clara | Eva | — |
| Hugo | Diogo | Eva | Bruno | Clara | Graça | Hugo |
| Inês | Bruno | Hugo | Bruno | — | — | — |

### Informação decisiva e limites das interpretações

- A informação verdadeira que inocentava Clara ficou privada com Diogo. A eliminação dele no primeiro dia permitiu que a falsa Vidente não tivesse uma contra-reivindicação viva; essa ausência não era prova de verdade.
- A reivindicação verdadeira de Caçador mudou o desempate, mas o Narrador não a confirmou. A credibilidade do blefe de Eva resultou depois das decisões dos outros agentes, não de mensagens oficiais da app.
- Eva adaptou a história aos votos anteriores: já votara Clara antes do desempate e usou isso para justificar a investigação inventada. Declarar Filipe inocente era compatível com o conhecimento de um lobo, sem implicar qualquer investigação real.
- Com Eva/Hugo, a app ofereceu verificar a vitória técnica da alcateia, mas alertou para poderes ou Insígnia capazes de alterar o resultado. O coordenador não confirmou essa vitória porque o disparo estava disponível. Não se impôs um vencedor manual.
- Hugo esperava que o disparo desse vitória à Aldeia. O caso de zero sobreviventes não lhe tinha sido explicado antes; o desfecho oficial corrigiu essa expectativa. Isto fundamenta uma hipótese de melhoria na explicação, sem demonstrar que a regra esteja ausente da documentação da app.

## O que a interface permitiu verificar

- **Recomeçar:** os nove nomes foram preservados, mas o modo regressou a Iniciante; o coordenador voltou a selecionar Normal. Existiu uma segunda confirmação de reinício.
- **Poderes:** existem revisão da escolha e confirmação definitiva com alvo e aviso de que não se pode alterar. O painel do narrador mostra estados e último uso, incluindo a cura em Clara. Não se propõe adicionar uma confirmação que já existe.
- **Desempate:** a app abriu automaticamente uma nova votação, limitou os candidatos a Bruno/Hugo e permitiu auto-voto. Os sete jogadores continuaram elegíveis para votar.
- **Amanhecer:** a morte de Alice aparece em negrito no guião, no histórico e como estado eliminado na carta; o título central é genérico. A captura mostra um overlay em fade. Uma imagem estática não mede duração ou qualidade da animação, e não prova que faltem animações.
- **Coerência de fase:** após encerrar o voto D1, o coordenador observou o toast «A aldeia acorda. Dia 1 · Todos têm uma história», enquanto o centro dizia «A aldeia volta a adormecer» e o guião anunciava a morte de Diogo. Não se mediu quanto tempo a discrepância persistiu. A captura posterior conserva o resultado secreto da investigação acima do guião, dentro da vista privada do narrador; não foi demonstrada divulgação aos jogadores.
- **Etapas indisponíveis:** na N3, cura, veneno e Vidente exigiram individualmente «Concluir e continuar», com guião normal e aviso privado. Esta cadência preserva informação secreta; qualquer aceleração deve evitar tornar papéis mortos identificáveis pelo tempo ou pela ordem das fases.
- **Fim:** a captura final mostra zero vivos, nove eliminados, cartas reveladas e o título narrativo. A exportação oficial explicita que não há equipa vencedora. A cadeia do disparo explica por que o resultado difere da expectativa do Caçador.

## Feedback individual — três propostas por agente

As propostas abaixo são uma síntese fiel das respostas individuais, não uma lista inventada pelo Narrador. Alice a Inês têm feedback conceptual. O Narrador combina a inspeção das capturas com os estados operacionais transmitidos pelo coordenador. As notas distinguem funções já observadas de hipóteses a validar.

### 1. Alice

1. **Evento:** Curou Clara na N1 e conservou o veneno. **Mudança desejada:** Consolidar na área privada da Bruxa o estado de cada poção, com noite e alvo da utilização. **Benefício:** Perceber recursos restantes sem reconstruir o histórico nem expor segredos.
   **Nota de validação:** Disponível/gasta e último uso já foram observados no painel do narrador; validar a experiência privada do jogador antes de duplicar essa informação.

2. **Evento:** Votou Eva com confiança muito baixa, após declarações semelhantes. **Mudança desejada:** Acrescentar ao guião uma ronda opcional de perguntas dirigidas, com oportunidade de resposta antes do voto. **Benefício:** Gerar informação mais útil e reduzir decisões baseadas em diferenças superficiais de linguagem.

3. **Evento:** Morreu na N2, mas ainda pôde decidir guardar o veneno. **Mudança desejada:** Explicar nas instruções privadas como a ação da Bruxa se resolve quando ela também é alvo nessa noite. **Benefício:** Compreender o valor e os limites de guardar uma poção, sem antecipar publicamente a morte.

### 2. Bruno

1. **Evento:** O debate inicial tinha critérios semelhantes e ninguém nomeara suspeitos. **Mudança desejada:** Oferecer campos opcionais: quem questiono, porquê e o que me faria mudar de ideias. **Benefício:** Comparar posições e reduzir acusações assentes apenas na formulação das palavras.

2. **Evento:** Enfrentou um desempate com Hugo depois da reivindicação de Caçador. **Mudança desejada:** Apresentar um resumo específico do desempate: candidatos elegíveis, contagem anterior e reivindicações identificadas como declarações. **Benefício:** Avaliar as defesas sem confundir argumento público com informação comprovada.
   **Nota de validação:** A app já restringiu automaticamente as opções a Bruno e Hugo; a proposta amplia o contexto, não corrige uma restrição ausente.

3. **Evento:** Soube do duelo Eva/Hugo que terminou sem sobreviventes. **Mudança desejada:** Disponibilizar a todos, desde o início, exemplos interativos sobre paridade, poderes pendentes, auto-voto e disparo do Caçador. **Benefício:** Tomar decisões informadas sobre finais que podem não ter vencedores.

### 3. Clara

1. **Evento:** Foi questionada por passar de ausência de suspeitas a um voto em Diogo. **Mudança desejada:** Ligar cada voto à declaração anterior e a uma confiança opcional, divulgada apenas quando os votos forem revelados. **Benefício:** Distinguir mudança de opinião de uma escolha que continua sem pistas sólidas.

2. **Evento:** Uma falsa visão de Eva levou à sua eliminação por 4–1. **Mudança desejada:** Registar autor, papel alegado, noite, alvo e resultado declarado numa tabela de reivindicações, identificada como testemunho não confirmado. **Benefício:** Comparar coerência com votos anteriores sem validar alegações nem revelar papéis.

3. **Evento:** A paridade não terminou o jogo e o último disparo não deu vitória à Aldeia. **Mudança desejada:** Destacar previamente as regras de paridade, poderes pendentes e zero sobreviventes; explicar a sequência concreta no encerramento. **Benefício:** Compreender por que eliminar o último Lobeco pode não equivaler a vencer.

### 4. Diogo

1. **Evento:** Investigou Clara na N1 e guardou a informação. **Mudança desejada:** Indicar no resultado privado quem conhece a informação e que a divulgação depende da fala do jogador. **Benefício:** Distinguir conhecimento pessoal de informação pública sem aconselhar uma estratégia.

2. **Evento:** Votou Bruno com suspeita fraca após ouvir posições semelhantes. **Mudança desejada:** Acrescentar ao histórico uma comparação das declarações por jogador, preservando as palavras usadas e sem pontuações automáticas de suspeita. **Benefício:** Encontrar diferenças reais e fundamentar melhor o voto.

3. **Evento:** Morreu no D1 e só depois conheceu o desfecho. **Mudança desejada:** Apresentar uma sequência final que ligue a continuação na paridade ao poder pendente e o disparo ao resultado sem vencedores. **Benefício:** Permitir que quem saiu cedo compreenda a conclusão da partida.

### 5. Eva

1. **Evento:** O verdadeiro Vidente morreu cedo e o seu blefe convenceu a aldeia. **Mudança desejada:** Enriquecer a revisão após a partida com ações reais, informação disponível a cada jogador e reivindicações públicas ligadas aos votos. **Benefício:** Explicar por que a estratégia funcionou sem divulgar segredos durante o jogo.

2. **Evento:** Escolheu não atacar Hugo e manteve os dois vivos. **Mudança desejada:** Explicar a consequência imediata de não atacar e, como variante acordada antes da partida, permitir uma regra para ciclos repetidos. **Benefício:** Distinguir uma escolha estratégica válida de uma sequência sem perspetiva de conclusão.
   **Nota de validação:** Uma regra de impasse seria uma opção nova de configuração; não foi aplicada nem assumida nesta partida.

3. **Evento:** O auto-voto de Hugo desencadeou o disparo e deixou zero sobreviventes. **Mudança desejada:** Mostrar a cadeia votação 2–0 → Hugo eliminado → disparo em Eva → zero sobreviventes → sem vencedores, incluindo a razão de a paridade anterior não encerrar. **Benefício:** Evitar confundir a morte do último lobo com uma vitória automática da Aldeia.

### 6. Filipe

1. **Evento:** O seu voto fraco em Diogo coincidiu com outros três. **Mudança desejada:** Associar ao voto uma justificação e confiança, com partilha opcional depois de fechar a votação. **Benefício:** Distinguir várias suspeitas frágeis de acusações sustentadas sem antecipar votos secretos.

2. **Evento:** Mudou de Hugo para Bruno após a reivindicação de Caçador. **Mudança desejada:** Juntar à reivindicação uma regra pública contextual do poder e a indicação de papel não confirmado. **Benefício:** Ponderar consequências sem confundir a declaração com validação do narrador.

3. **Evento:** Aceitou a falsa visão de Eva e votou Clara. **Mudança desejada:** Rever cada decisão em duas perspetivas: o que Filipe sabia então e o que os papéis revelados esclarecem. **Benefício:** Compreender como a afirmação acertada da sua inocência tornou credível uma acusação falsa, sem avaliação retrospetiva injusta.

### 7. Graça

1. **Evento:** Retirou a suspeita de Clara ao reconhecer que todos tiveram de escolher com pouca informação. **Mudança desejada:** Comparar por jogador o voto, a justificação dada na altura e correções posteriores, mantendo os momentos distintos. **Benefício:** Evitar que acusações retiradas continuem a pesar como posições atuais.

2. **Evento:** As falsas visões de Eva orientaram a morte de Clara e depois a sua. **Mudança desejada:** Registar alegações com autor, noite, alvo e resultado, sempre marcadas como afirmação do jogador não confirmada. **Benefício:** Verificar coerência sem dar às declarações a autoridade de um resultado da app.

3. **Evento:** A paridade e o tiro final aconteceram depois da sua eliminação. **Mudança desejada:** Explicar nas regras como poderes pendentes afetam o encerramento e apresentar a sequência que determinou o resultado final. **Benefício:** Distinguir eliminar o último Lobeco de obter uma vitória da Aldeia.

### 8. Hugo

1. **Evento:** Auto-votou esperando dar a vitória à Aldeia, mas o disparo deixou zero sobreviventes. **Mudança desejada:** Incluir na explicação privada do Caçador um exemplo do duelo final que pode terminar sem equipa vencedora. **Benefício:** Decidir conhecendo a condição real de vitória, além da eliminação do adversário.
   **Nota de validação:** O exemplo de zero sobreviventes não tinha sido transmitido a Hugo antes da decisão. Não verificámos se já está explicado na documentação ou na vista privada da app.

2. **Evento:** Confiou nas visões inventadas e votou em duas Aldeãs. **Mudança desejada:** Complementar o histórico com alegações atribuídas, incluindo autor, noite alegada, alvo e resultado declarado. **Benefício:** Comparar versões sem transformar declarações convincentes em factos.

3. **Evento:** Restaram dois jogadores e discutiu-se um possível impasse. **Mudança desejada:** Criar uma apresentação do duelo final com opções legais, efeitos dos empates e existência ou ausência de regra oficial de impasse. **Benefício:** Reduzir repetição e incerteza, distinguindo eventual acordo de encerramento de uma vitória.

### 9. Inês

1. **Evento:** Votou Bruno com um indício que também podia aplicar-se a Filipe. **Mudança desejada:** Oferecer um formato opcional de suspeita, frase que a sustenta e condição para mudar de opinião, referenciável na justificação do voto. **Benefício:** Comparar critérios e reconhecer diferenças frágeis antes de eliminar alguém.

2. **Evento:** Mudou de Hugo para Bruno depois da reivindicação de Caçador. **Mudança desejada:** Marcar a reivindicação como não confirmada e permitir consultar a regra pública do papel, incluindo o momento e a obrigatoriedade do poder. **Benefício:** Avaliar risco sem dar validação automática a uma alegação estratégica.

3. **Evento:** Morreu na N3 por decisão de Eva e só no balanço soube da motivação. **Mudança desejada:** Rever momentos decisivos: mudanças de voto, alegações falsas e efeitos dos poderes no resultado, separando factos registados de motivações relatadas. **Benefício:** Perceber a contribuição de quem morreu e explicar por que o último lobo eliminado não garantiu vitória.

### 10. Narrador

1. **Evento:** As capturas mostram a morte em negrito no guião, mas o centro é dominado por um título genérico; após o voto D1 houve mensagens de fase contraditórias. **Mudança desejada:** Dar à transição um cartão persistente com Dia/Noite, nome do eliminado e estado; alinhar toast, título, guião e ação seguinte com a mesma fase. Acrescentar uma animação breve opcional, com redução de movimento e forma de repetir o anúncio. **Benefício:** Tornar o acontecimento decisivo imediatamente identificável e evitar que o narrador tenha de reconciliar mensagens divergentes.
   **Nota de validação:** Foi observado um overlay em fade no amanhecer. Esta proposta melhora destaque e coerência; não afirma ausência de animação. Usar nome ou avatar neutro, preservando causa e papel secretos.

2. **Evento:** Jogar outra vez preservou os nove nomes, mas regressou a Iniciante. **Mudança desejada:** Oferecer repetir com a mesma configuração, com resumo do modo Normal e composição antes da confirmação, além de alterar configuração. **Benefício:** Evitar uma partida iniciada com composição inesperada e reduzir trabalho repetido.
   **Nota de validação:** Observação operacional comunicada pelo coordenador que executou o browser; ele teve de selecionar Normal novamente.

3. **Evento:** O ecrã final mostra A aldeia ficou em silêncio e zero vivos; o JSON é que explicita team=nenhuma. **Mudança desejada:** Juntar ao título narrativo o resultado Sem vencedores e uma explicação curta da sequência final, ligada à regra de zero sobreviventes. **Benefício:** Resolver a discrepância entre a expectativa de Hugo e o resultado efetivo sem exigir exportar ou ler JSON.
   **Nota de validação:** Captura final e exportação oficial confirmam o desfecho. Isto é clareza de apresentação; não é uma afirmação de erro na regra implementada.

## Síntese priorizada

P1 significa trabalhar primeiro pelo impacto nesta partida; P2 significa melhoria útil ou validação de uma hipótese. A frequência conta agentes únicos que propuseram o tema, uma vez por tema; os grupos podem sobrepor-se. Não é uma medida estatística de preferência.

| Prioridade | Proposta agrupada | Recorrência | Fundamentação e primeiro passo |
|---|---|---:|---|
| P1 | Explicar condições de fim, poderes pendentes, auto-voto e zero sobreviventes; mostrar a cadeia causal no resultado | 8/10 | A decisão final de Hugo assentou numa expectativa de vitória que não correspondeu ao resultado. Verificar onde a regra já está documentada e destacá-la nos contextos relevantes, sem revelar poderes secretos ao público. |
| P1 | Registo de reivindicações separado de eventos confirmados, com acesso às regras públicas do papel | 6/10 | A falsa Vidente orientou duas eliminações. Marcar toda entrada manual como declaração atribuída e não confirmada; manter o blefe possível. Nunca validar publicamente a verdade da alegação durante a partida. |
| P1 | Coerência entre toast, fase, guião e ação seguinte; destaque visual do evento com nome | 1/10 | A discrepância de fase foi observada pelo coordenador e as capturas sustentam a questão de hierarquia visual. Usar texto persistente e redução de movimento; não depender apenas de animação ou cor. |
| P2 | Histórico que liga declarações, votos, razões e correções; revisão por informação disponível na altura | 8/10 | As mudanças de voto e acusações retiradas foram centrais. Integrar no histórico/bloco de notas existente, preservando votos secretos até ao fecho e distinguindo motivos relatados de ações oficiais. |
| P2 | Estrutura opcional para perguntas, evidência e condição de mudança de opinião | 4/10 | O primeiro debate gerou falas quase iguais. É uma melhoria de facilitação do guião; não um defeito comprovado da UI, pois a dinâmica também foi determinada pelo Narrador. |
| P2 | Repetir a mesma configuração ao iniciar nova partida | 1/10 | O retorno a Iniciante foi observado nesta repetição. Mostrar modo e composição antes de iniciar torna a escolha concreta e evita surpresas. |
| P2 | Validar clareza do privado: recursos, resultados e ordem de resolução | 2/10 diretamente (Alice, Diogo) | O painel do narrador já mostra recursos e resultados. Inspecionar a vista real dos jogadores antes de implementar duplicações; explicar a interação da Bruxa com a própria morte. |

Uma revisão final pode incluir as declarações e motivações dos agentes porque foram recolhidas nesta sessão. Para uma partida presencial comum, essas entradas só existem se os participantes ou o narrador as registarem; não devem ser inferidas automaticamente a partir do JSON.

## Evidência e ficheiros

- [Histórico oficial completo — JSON](segunda-partida/segunda-partida-historico.json): decisões aceites, papéis, votos, poderes e resultado.
- [Resultado final — captura](segunda-partida/segunda-partida-resultado.jpg).
- [Amanhecer do Dia 2 — captura do narrador](segunda-partida/segunda-partida-amanhecer2.jpg).
- [Encerramento do voto do Dia 1 — captura do narrador](segunda-partida/segunda-partida-votacao1.jpg).
- [Notas do ensaio e feedback estruturado](segunda-partida/segunda-partida-notas.json): sínteses das falas, razões e propostas; separadas da exportação oficial.

As capturas e o JSON contêm os segredos da partida, agora terminada. A visualização final foi deixada aberta na app pelo coordenador. Nenhuma conclusão sobre a experiência visual dos jogadores foi inferida a partir da vista do narrador.
