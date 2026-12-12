# Memória das experiências com agentes

**Ciclo encerrado em 12 de dezembro de 2026.** A referência para futuras execuções é a [S5 com memória revista](agentes-memoria.html), comparada com cinco controlos de memória inicial. As cinco séries somam 25 partidas de 25 jogadores (17 vitórias da aldeia, 7 da alcateia e 1 do casal). Os controlos adicionais não entram neste total. A aldeia venceu os cinco controlos, contra duas vitórias da aldeia, duas da alcateia e uma do casal na S5.

- [Procedimento para repetir as partidas ou restaurar o arquivo](../tests/ui/agents/README.md)
- [Dados da S5 e dos controlos](agentes-memoria.json)
- [Auditoria das 15 vitórias da aldeia](auditoria-agentes.html)

A versão de referência preserva as estratégias, pesos e regras da S4, com a posição pública revista e a alegação de Vidente original. A chave das sementes é `aldeia-20261212`. As propostas de experiências abaixo são hipóteses para uma eventual retoma. A avaliação de animações pode usar esta versão sem alterar a estratégia. Os ensaios históricos não medem a qualidade percebida de animações por pessoas.

Atualizado a 12 de dezembro de 2026. Consultar antes de mexer nos perfis. Acrescentar uma entrada no fim de cada série, incluindo resultados que contrariem hipóteses anteriores. Manter a distinção entre o que observámos, a explicação possível e o teste que permite distingui-la de outras explicações.

[Comparação das 20 partidas](agentes-quatro-series.html) · [Comparação das primeiras 15 partidas](agentes-tres-series.html) · [Dados sem identificadores de sessão](agentes-series.json) · [Como repetir e medir](../tests/ui/agents/README.md) · [Contexto da primeira série](UI-WITCH-QA.md) · [Relatório da segunda série](relatorio-agentes-25.html)

## Referência fixa

Cinco distribuições de 25 jogadores em [deals.json](../tests/ui/agents/deals.json). As mesmas cartas por lugar e os mesmos pares em cada repetição. Preservar modo Normal, cinco Lobecos, 16 Aldeões comuns, Vidente, Caçador, Cupido e Bruxa. Sem Insígnia nem encerramento antecipado por empate técnico. Rodar os perfis cinco lugares por mesa. São agentes programados em sessões independentes, com debate simulado. Não extrapolar para o equilíbrio entre humanos.

| Indicador | S1 · qaD | S2 · rematch | S3 · third |
|---|---:|---:|---:|
| Vitórias da aldeia | 0/5 | 5/5 | 5/5 |
| Rondas | 55 | 33 | 29 |
| Não Lobos que votaram em Lobos, por voto | 141/546 | 313/499 | 375/474 |
| Saídas por votação que eram Lobos | 9/49 | 22/33 | 24/29 |
| Votações com ≥ 75% no mesmo alvo | 6/52 | 31/33 | 21/29 |
| Votos entre Lobos | 29/191 | 0/110 | 44/96 |
| Vidente escolheu Lobo conhecido quando podia | 2/12 | 9/9 | 10/10 |
| Votos diferentes da proposta inicial | sem medição | 55/609 | 224/570 |
| Venenos que repetiram o ataque | 1/1 | 1/3 | 0/1 |

## S1 · Quando o perfil ignora o que sabe

A precisão dos não Lobos foi 25,8%, perto dos 26,7% esperados por escolha uniforme entre candidatos elegíveis. A Vidente desperdiçou dez oportunidades de votar num Lobo identificado. Manter o teste de Rita com o perfil 6 em proposta, revisão, voto e desempate. Associar os registos ao número exato do jogador. Separar investigação bem-sucedida de utilização da pista.

## S2 · A maioria reforça o mesmo erro

A memória e a revisão coincidiram com melhor aproveitamento das pistas, mas 31 de 33 escrutínios concentraram pelo menos 75% dos votos. Quatro inocentes receberam 24/25 no primeiro dia. Nenhum Lobo votou em aliados. Corrigimos nos ensaios preliminares o bluff após a revelação pública da Vidente e espaçámos a abertura das cartas em grupos de quatro. Conservar estes controlos. Não deduzir que a capacidade do Caçador melhorou com um único acerto.

## S3 · Mais divergência, sequência final previsível

1. **Independência parcial.** A média de alvos distintos por votação passou de 3,56 para 2,21 e depois 4,24. A concentração em S3 baixou mas continua muito acima de S1. Medir a dispersão por dia e dimensão da mesa. Não premiar divergência à custa de ignorar factos privados.
2. **Credibilidade demasiado previsível.** Os cinco primeiros bluffs coincidiram com a saída do inocente acusado, com 8/25, 10/25, 9/25, 21/24 e 20/25. Todos os autores saíram no dia seguinte. Os outros 11 bluffs não eliminaram o alvo. A política do primeiro Lobo vivo obriga-o a reclamar a carta no primeiro dia. Comparar silêncio, acusação comum e bluff condicional. Medir também a sobrevivência do autor no dia 2.
3. **Sacrifícios frequentes.** As 44 escolhas de aliados foram intencionais nos registos de decisão. Recontando sem esses votos, mantendo os restantes fixos, só mudou a liderança da mesa 2 no dia 3. Sem o voto de Luz em Xavier, haveria 6–6 entre Xavier e Fábio. Não é uma simulação de como os restantes teriam reagido. Separar limiar de sacrifício e capacidade de enganar a mesa.
4. **Bruxa.** Na mesa 4, a prudente deixou Isa morrer e salvou Diogo na segunda noite. A equilibrada jogou na mesa 1 e as ousadas nas mesas 2, 3 e 5. Na mesa 2, só Zé votou em Noa no dia 2, mas a Bruxa eliminou Noa na noite seguinte. Guardar o desfecho até à noite seguinte além da votação imediata. Um único veneno não permite escolher perfil. Repetir a mesma distribuição trocando apenas o estilo. Não atribuir conhecimento da vítima depois de esgotar a cura.
5. **Casal.** Zero votos contra o par e zero ataques confirmados pelo próprio Lobo contra o par nas três séries. A nova proteção não demonstrou melhoria dessa métrica. Gabi e Bento perderam na segunda ronda da mesa 1. Rita e Luís perderam na sexta da mesa 5. Medir sobrevivência conjunta, ameaças e vetos efetivos em casos mistos. Não confiar apenas em vitórias.
6. **Debate.** Houve 177 defesas, 103 contestações do histórico, 42 objeções a versões incompatíveis e cinco respostas a defesas. Das 570 propostas, 192 mudaram na revisão e 224 diferiram do voto final. Não somar esses dois conjuntos. Uma revisão substitui a voz anterior. Experimentar a mesma sequência de intervenções com e sem réplicas. Verificar se os agentes favorecem quem fala primeiro, dado que a procura de contradições usa a primeira versão incompatível.
7. **Papéis especiais.** A Vidente aproveitou 10/10 oportunidades, com oito alvos eliminados no escrutínio. Na mesa 1, Tomás foi denunciado no primeiro dia e só saiu no quinto. O Caçador eliminou Luís, inocente. Apenas um disparo em S3. Manter casos específicos de morte em cadeia e auditar separadamente quem era elegível.
8. **Validação.** Os cinco finais, 570 boletins, consensos, pares, lugares, ações das poções e vencedores foram conferidos. A mesma aplicação foi usada nas 130 sessões Chromium de S3. Não houve transbordo horizontal nas medições. Os 108 testes passaram. Sem cobertura nova de Safari físico ou do Azure. A restrição de diretório do servidor de testes impediu o primeiro arranque após a mudança de pasta. Mantê-la alinhada com o lançador.

### Próximo ensaio

Fixar também a ordem de fala e as escolhas aleatórias ou guardar uma semente reproduzível. Mudar um fator por vez. Começar por permitir ao primeiro Lobo ficar em silêncio. Comparar os cinco pares de mesas antes de propor alterações às regras. Não usar uma taxa de vitórias predeterminada como critério de sucesso.

### Modelo para acrescentar observações

- Data, série, versão, distribuição, perfis, ambiente e alterações isoladas.
- Observação, casos por mesa, numerador, denominador e comparação com as referências.
- Hipótese, explicações alternativas e limites da amostra.
- Teste de regressão ou próximo ensaio, estado e ligação aos dados anonimizados.


## S4 · Bluff opcional, 12 de dezembro de 2026

[Relatório completo](agentes-quatro-series.html) · [Dados das quatro séries](agentes-series.json) · [Critérios e repetição](../tests/ui/agents/README.md)

A única mudança de estratégia face à S3 foi escolher quando alegar uma investigação falsa. Mantivemos o porta-voz escolhido à noite e o alvo da suspeita comum. A ordem relativa de fala dos participantes em comum foi recuperada da S3, sem reutilizar decisões. Os desempates internos dos perfis continuam aleatórios. O controlo da ordem, as escolhas noturnas e a variação nas investigações impedem isolar um efeito causal.

| Indicador | S1 | S2 | S3 | S4 |
|---|---:|---:|---:|---:|
| Vitórias da aldeia | 0 | 5 | 5 | 5 |
| Rondas totais | 55 | 33 | 29 | 36 |
| Porta-vozes iniciais vivos após a ronda 2 | 5 | 0 | 0 | 4 |
| Lobos vivos após a ronda 2 | 20 | 19 | 20 | 24 |
| Falsas denúncias no dia 1 | — | 5 | 5 | 1 |
| Alvo de bluff saiu no escrutínio | — | 6/14 | 5/16 | 1/5 |
| Autor saiu até ao fim da ronda seguinte, por alegação | — | 14/14 | 15/16 | 5/5 |
| Votos dos não Lobos contra Lobos | 141/546 | 313/499 | 375/474 | 289/545 |
| Votações com concentração ≥ 75% | 6/52 | 31/33 | 21/29 | 17/39 |
| Votos entre Lobos | 29/191 | 0/110 | 44/96 | 41/148 |
| Saídas por votação que eram Lobos | 9/49 | 22/33 | 24/29 | 23/36 |

Em S1, o lugar do porta-voz serve apenas de referência. Os traços indicam ausência de registo comparável. Contamos as alegações separadamente, mesmo que o autor tenha repetido o bluff nas séries anteriores.

### O que aprendemos

- **Escolha real.** Em 39 escrutínios houve 19 escolhas livres, com 14 acusações comuns e cinco falsas visões. Separar as 15 decisões com Vidente revelada, quatro com bluff anterior e uma sem porta-voz. A ausência aconteceu na mesa 1 depois de o Caçador levar Tomás. A Vidente já tinha sido revelada. A precedência das categorias evita dupla contagem.
- **Risco elevado.** Noa, Olga e Rita tentaram defender-se na mesa 5. Elsa tentou salvar Mário no desempate da mesa 4. Gabi contestou Rita nessa mesma mesa. Apenas o alvo de Noa saiu no escrutínio. A autora do último bluff da mesa 5 saiu de imediato e os outros quatro autores na ronda seguinte. Uma associação com pressão prévia é plausível, dado que a política intervém sobretudo quando já há perigo.
- **Abertura e fim.** Os quatro porta-vozes que evitaram o bluff no primeiro dia sobreviveram à segunda ronda. Noa, a única que arriscou, não sobreviveu. Não inferir que o silêncio garante sobrevivência. Os cinco primeiros eliminados pelo voto continuaram a ser inocentes, um por mesa. Os 24 Lobos que chegaram ao fim da segunda ronda acabaram todos eliminados.
- **Menos concentração.** A média de alvos distintos passou de 4,24 para 6,41. Houve três desempates e nenhum empate persistente. Foram registadas 276 defesas, 306 revisões com mudança e 342 votos diferentes da proposta inicial, métricas sobrepostas. As réplicas caíram de 150 para 12, incluindo zero contestações de histórico. A proibição de repetir o bluff reduz a oportunidade de confrontar o mesmo autor. Não interpretar automaticamente como perda de qualidade de diálogo.
- **Outros fatores.** A Vidente passou de 10/22 para 4/20 investigações positivas. Aproveitou as quatro oportunidades. Em S4 nas mesas 2 e 3 a Vidente saiu no segundo dia e os cinco Lobos chegaram à quinta noite. Em S3 e S4, na mesa 1, Mário investigou pessoas diferentes antes do primeiro debate. A Bruxa atingiu um Lobo em duas utilizações do veneno e o Caçador um em quatro disparos.
- **Validação.** Cinco finais conferidos com as distribuições, regras, pares, votos, confirmações da alcateia, poderes e vencedores. 693 votos em 130 sessões Chromium com toque, sem transbordo horizontal nas medições. Os 112 testes passaram. Os novos testes cobrem espera, proteção de par e aliados, resposta a denúncia, defesa própria, pressão externa e lista curta de candidatos. O campo de auditoria privado não é enviado na proposta pública. Todas as medições são locais.

### Próximo ensaio sugerido

Preservar esta versão como referência. Antes de testar outra política, controlar também a aleatoriedade por perfil, turno e tipo de ação. Comparar a mesma decisão em condições idênticas até ao primeiro bluff. Testar um requisito de apoio independente antes de contrariar a Vidente, mantendo os restantes critérios. Medir a sobrevivência do autor e do aliado ameaçado na votação e na ronda seguinte. A condição de fim de jogo usa a extensão da lista de alvos, que pode ser curta num desempate mesmo com muita gente viva. Não foi ativada nesta série. Acrescentar um cenário específico para distinguir esses casos.

## Auditoria das 15 vitórias consecutivas · 12 de dezembro de 2026

[Relatório interativo e cenários por série](auditoria-agentes.html) · [Medições agregadas, resultados por mesa e por semente](auditoria-agentes.json)

**Conclusão principal.** A alcateia protege os aliados na proposta inicial. A memória pública guarda essa proposta, mesmo após uma revisão. Quando a carta de um Lobo aparece, favorece sistematicamente quem o acusou. Esse sinal pode revelar a equipa por comportamento, mesmo sem a Vidente. É a explicação com maior suporte nos escrutínios reconstituídos. Para medir o efeito em vitórias são precisas partidas completas emparelhadas.

### Evidência e verificações para repetir

1. **Privacidade.** Conferidos 1 872 registos de voto individuais em S2–S4, com cruzamento de cartas públicas, par, equipa, propostas anteriores e pistas privadas reconhecidas. Não foi detetada informação privada indevida nos campos auditados. A S1 só preservou 100 registos individuais dos 737 votos. Os resultados de todos os escrutínios estão disponíveis. Manter a separação entre [vista do servidor](../server/game.js#L1010) e [dados de decisão](../tests/ui/agents/play.mjs#L273). Verificar também as razões em texto livre quando entrarem novos perfis.
2. **Recuperação.** Das 33 saídas por votação com a Vidente já eliminada, 27 foram Lobos. Nos nove escrutínios finais das mesas 2 e 3 de S4 foram nove. Na reconstituição destes nove, a média de lideranças isoladas de Lobos caiu de 6,06 para 1,81 sem o histórico das propostas. A primeira revelação pode depender da dispersão dos votos, de um poder ou de um aliado. Medir a fase anterior e posterior à primeira revelação em separado.
3. **Sinal comportamental.** Em S1 os Lobos apontaram aliados em 33/191 propostas. De S2 a S4 foram 0/354. Da ronda 3 em diante, sem desempates, 772/901 presenças de não Lobos tinham acusado um Lobo já revelado, contra 0/191 presenças de Lobos. Na S3 as posições revistas dariam esse álibi aos Lobos em 46/46 presenças. Ver [pontuação histórica](../tests/ui/agents/strategy.mjs#L19), [defesa](../tests/ui/agents/strategy.mjs#L254) e [gravação das propostas](../tests/ui/agents/play.mjs#L706). Contar presenças por escrutínio, não pessoas únicas.
4. **Sacrifícios.** A remoção aritmética dos 85 votos em aliados muda a liderança ou o conjunto de empatados em 4/38 escrutínios com esses votos. Em 63/68 saídas de Lobos sem desempate, nem concentrar toda a alcateia no não Lobo mais votado mudaria o primeiro lugar com os outros votos fixos. Ao substituir no histórico só as propostas comuns revistas para acusar um aliado, a média de lideranças de Lobos desce de 66,31 para 46,75 por 101 escrutínios. Esse diagnóstico usa as equipas a posteriori. Não fornecer esse filtro aos agentes.
5. **Aleatoriedade.** Variar sementes alterou o líder ou a existência de empate em 57/101 escrutínios. Inverter a ordem de intervenção mudou em média 37,06 resultados mas manteve quase igual o total de lideranças de Lobos. Para comparar vitórias, fixar também as decisões noturnas por semente, jogador e etapa. Não tratar as distribuições repetidas como amostras independentes.
6. **Argumentação.** Em S4 houve 236 defesas mas só três réplicas nos 31 escrutínios sem alegações de Vidente. Nas três séries, retirar réplicas alterou em média 0,25 resultados em 101, retirar defesas e réplicas mudou 2,38 e retirar a circulação da conversa atual mudou 45. A proposta revista troca a justificação por uma frase genérica. Distinguir influência da identidade do alvo e do conteúdo do argumento em testes futuros.

### Método de referência

Não foram alterados os agentes. Usámos os registos locais de debate e estados individuais, recuperando o histórico pessoal anterior à proposta e à revisão de cada escrutínio. Foram executadas 14 condições distintas, incluindo a referência, sobre 101 escrutínios de S2–S4, com 16 sementes emparelhadas por mesa, escrutínio, jogador e etapa. A referência foi repetida nos dois lotes com resultados idênticos por semente. Os cenários reconstituem proposta, defesa, réplica quando aplicável, revisão e voto. Cada votação recomeça nos lugares e opções reais, mesmo que a simulação anterior desse outro resultado. Os 22 624 ensaios distintos não reproduzem trajetórias de jogo completas.

A referência teve 66,31 lideranças isoladas de Lobos por 101 escrutínios, contra 69 observadas. Sem memória das propostas, 28,19. Sem notas privadas no debate atual, 61,88. Com posições revistas anteriores, 37,06. Em todas as 15 mesas retirar o histórico baixou a média. Os efeitos sobrepõem-se. As notas e versões antigas não foram apagadas das consequências das decisões passadas. O JSON inclui as amplitudes e os valores por semente. Os registos brutos e cópias locais de versões anteriores permanecem fora da documentação publicada.

### Próximo ensaio sugerido, ainda não executado

Substituir apenas a posição pública guardada pela posição revista de **todos** os jogadores. Conservar separadamente quem alegou uma visão e contra quem. Não usar a verdade das cartas vivas, os votos privados nem um filtro especial para Lobos. Comparar jogos completos com sementes emparelhadas. Manter bluff, cartas, regras e pesos inalterados. Medir a proporção de álibis por equipa, a sobrevivência depois da primeira revelação e as vitórias. Não ajustar o modelo para forçar 50% de vitórias.

## S5 · Memória revista e controlos emparelhados · 12 de dezembro de 2026

[Relatório](agentes-memoria.html) · [Dados agregados e por mesa](agentes-memoria.json) · [Reprodução](../tests/ui/agents/README.md)

A única alteração de estratégia foi guardar a posição pública revista de todos os jogadores. Quando o autor de uma alegação de Vidente muda de alvo, ficam registados a alegação com o alvo original e a posição revista. Sem mudança de alvo há um só registo. O voto privado nunca é usado como posição pública. A alcateia continua a evitar aliados na proposta e a poder sacrificá-los na revisão. A memória agora permite que essa revisão dê credibilidade.

Cinco partidas de 25 em S5 e cinco controlos com memória inicial, pela interface local com toque. Mesmos pares, cartas, lugares, perfis, regras, pesos, acordo noturno e bluff. A ordem relativa de fala segue S4. A chave de aleatoriedade dos perfis é `aldeia-20261212`, segmentada por mesa, ronda, etapa, jogador e ação. O controlo repete a política de S4 sob essas sementes e fica fora da contagem das séries históricas.

| Indicador | Controlo inicial | S5 revista |
|---|---:|---:|
| Vitórias da aldeia / alcateia / casal | 5 / 0 / 0 | 2 / 2 / 1 |
| Rondas | 35 | 54 |
| Votos / escrutínios | 627 / 34 | 805 / 59 |
| Presenças com álibi entre Lobos | 0/72 | 84/120 |
| Presenças com álibi entre não Lobos | 239/316 | 293/373 |
| Lobos vivos após a ronda 2 | 22 | 22 |
| Lobos entre as saídas pelo voto após revelação do primeiro Lobo | 18/23 | 15/33 |
| Votos de não Lobos em Lobos | 329/507 | 231/617 |
| Desempates / empates persistentes | 0 / 0 | 8 / 4 |

### Conclusões preservadas

1. **Efeito emparelhado.** Primeira votação idêntica em todos os pares. Os primeiros alvos diferentes surgiram nas propostas das rondas 2, 2, 3, 3 e 2. A aldeia manteve as mesas 1 e 2. A alcateia venceu as mesas 3 e 4 e o casal venceu a mesa 5. Isto sustenta a hipótese da auditoria, sem estabelecer uma taxa de vitória geral. S4 e o controlo diferem nas sementes.
2. **Credibilidade.** Desde a terceira ronda, sem desempates, um álibi corresponde a ter acusado alguém já revelado como Lobo. Contam-se presenças por escrutínio. A diferença entre equipas passou de 75,6 para 8,6 pontos percentuais. Na mesa 3 Yara acumulou álibis com Ana e Cátia. Na mesa 4 José passou a acusar os quatro aliados nas revisões. No dia 9 mudou para Mário depois de uma falsa visão contra Yara. As duas informações ficaram preservadas. Na S5 houve seis mudanças de alvo em 22 alegações.
3. **Sobrevivência.** Fim da ronda seguinte à primeira morte de Lobo, por mesa e em ambos os braços, 4, 4, 4, 3 e 3 Lobos vivos. A primeira morte passou da ronda 3 para a 6 na mesa 5. Os três Lobos sobreviventes da S5 incluem Rita, que venceu pelo casal com Luís. Nos controlos, a aldeia eliminou todos.
4. **Duração e riscos.** Mais 54,3% de rondas. Os quatro empates persistentes ocorreram todos na mesa 4, dias 7, 11, 12 e 13. No dia 12 Rita já conhecia a equipa de José mas a votação ficou 1–1–1. Em S5 a Bruxa da mesa 2 gastou o veneno em Bento, já atacado pela alcateia. Não alterámos o comportamento da Bruxa nem os desempates.
5. **Validação.** Dez jogos em 260 sessões Chromium com toque. Conferidos distribuição, pares, consensos, poções, boletins, memória individual e vencedores. Reproduzidos os debates e os 1 432 votos dos 93 escrutínios a partir das entradas guardadas. Não houve divergências. Sem transbordo horizontal nas medições. 116 testes aprovados. Os testes são locais e o debate presencial é simulado.
6. **Próxima experiência.** Repetir os pares com várias famílias de sementes, sem mudar os pesos. Comparar álibis, duração, influência de uma revisão tardia e empates em mesas pequenas. Cinco pares não bastam para concluir que o jogo está equilibrado.
