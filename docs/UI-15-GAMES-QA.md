# Votação, poderes e legibilidade em 15 partidas

12 de dezembro de 2026 · Interface `302e1fe` · [CI 49027030379](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/49027030379)

## O que mudou para quem joga

- A carta revelada começa pelo nome e pelo acesso ao poder. No ecrã de 320 × 568, a instrução para voltar a escondê-la fica visível. O reflexo da carta de Aldeão é mais discreto.
- A confirmação definitiva identifica a escolha. Depois do envio, o jogador vê o comprovativo e «A aguardar o narrador». Desaparece a indicação de que ainda é a sua vez.
- As informações secretas aparecem antes da grelha de voto. As duas colunas reduzem a deslocação. O realce de uma mudança de voto na alcateia dura 440 ms.
- O narrador vê um guião mais curto e pode abrir as instruções privadas. O chamamento de um poder indisponível mantém-se para evitar revelar informação à mesa.
- A votação mostra os dois primeiros resultados e assinala empates. A contagem completa mantém a ordem dos lugares. «Ir para o fecho» apenas leva ao controlo de encerrar.

## Como testámos

Cinco partidas por dimensão, cada uma com um narrador adicional. Os 255 lugares foram ocupados por agentes de teste com estratégias programadas, rodadas entre partidas a partir de 25 perfis. Cada jogador tinha uma sessão independente, com acesso ao seu ecrã, mensagens, informação privada e propostas de debate simulado. As escolhas passaram pelos controlos da aplicação. Quando a segunda proposta dos lobos continuava dividida, a automação procurava um compromisso pelo alvo mais proposto. As vitórias não medem o equilíbrio do jogo.

Usámos Chromium com toque em 320 × 568, 375 × 667, 390 × 844 e 412 × 915, com movimento reduzido no lugar 6. Os 270 ecrãs carregaram `index-HAOwY4C6.js` no servidor local de produção. O diretório publicado pelo CI coincidiu integralmente com o local. A validação no Azure consta do [registo da publicação](DEPLOYMENT.md). As partidas não equivalem a um teste com 255 pessoas ou em dispositivos físicos.

## Resultados

«Ronda» é a última ronda do histórico. As votações incluem as repetições. A coluna da Bruxa conta decisões de guardar e de usar, por essa ordem. As decisões incluem ações do narrador e registos de resultado.

| Jogadores | Partida | Resultado | Ronda | Votações | Repetições | Guardar / usar | Decisões |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 8 | 1 | A alcateia venceu. | 3 | 2 | 0 | 2 / 0 | 67 |
| 8 | 2 | A alcateia venceu. | 4 | 4 | 1 | 1 / 2 | 98 |
| 8 | 3 | A aldeia está a salvo. | 4 | 4 | 1 | 5 / 1 | 94 |
| 8 | 4 | A aldeia está a salvo. | 2 | 1 | 0 | 2 / 2 | 49 |
| 8 | 5 | O amor venceu. | 3 | 3 | 0 | 4 / 1 | 73 |
| 18 | 1 | A alcateia venceu. | 6 | 6 | 0 | 2 / 0 | 196 |
| 18 | 2 | A alcateia venceu. | 8 | 9 | 2 | 2 / 2 | 226 |
| 18 | 3 | A alcateia venceu. | 9 | 9 | 1 | 7 / 1 | 237 |
| 18 | 4 | A aldeia está a salvo. | 7 | 7 | 0 | 2 / 2 | 210 |
| 18 | 5 | A alcateia venceu. | 8 | 8 | 1 | 4 / 1 | 264 |
| 25 | 1 | A alcateia venceu. | 10 | 11 | 1 | 4 / 1 | 395 |
| 25 | 2 | A aldeia está a salvo. | 10 | 11 | 1 | 2 / 2 | 358 |
| 25 | 3 | A alcateia venceu. | 12 | 11 | 0 | 12 / 1 | 418 |
| 25 | 4 | A aldeia está a salvo. | 11 | 12 | 1 | 2 / 2 | 348 |
| 25 | 5 | A alcateia venceu. | 12 | 11 | 0 | 6 / 1 | 417 |

- A aldeia registou 1223 votos em 109 escrutínios. Houve 9 segundas votações e 6 empates persistentes. Sem Insígnia, o segundo empate deixa a aldeia sem eliminação nessa votação (livro de regras, p. 28). Com Insígnia, o portador decide o primeiro empate. [Exemplo anterior](UI-MOTION-QA.md) e [testes das duas variantes](../tests/game.test.js#L294).
- Em 109 decisões da alcateia, 63 tiveram votos divergentes. Verificámos em cada noite que os últimos votos e as 330 confirmações coincidiram por jogador e alvo. Na interface, a confirmação ficou indisponível durante a divergência.
- A Bruxa guardou a cura 14 vezes e usou-a 13 vezes. Guardou o veneno 43 vezes e usou-o 6 vezes. A comparação por ronda, pessoa, poção e alvo não encontrou divergências. O histórico inclui 15 escolhas de Cupido, 43 da Vidente e 15 do Caçador.
- Em 2116 medições não detetámos transbordo horizontal. As 1223 áreas de confirmação medidas após selecionar o alvo estavam dentro da área útil, acima da navegação. O lugar com movimento reduzido não registou as animações monitorizadas. Estas medições não avaliam a fluidez em hardware real.

## Correção da automação e limites

A estratégia antiga podia selecionar a primeira pessoa quando pretendia guardar a poção. [A nova função](../tests/ui/witch.mjs) representa guardar sem alvo e usar com alvo explícito. Para antes da confirmação se o texto não corresponder. [Testes de regressão](../tests/vote-ux.test.js) e [ensaio da interface](../tests/ui/motion-flow.mjs) cobrem a revisão. Nesta série a Bruxa privilegiou a própria sobrevivência e a do par, podendo curar uma vítima única depois da primeira ronda. Nas partidas pares pôde usar veneno após acusações repetidas.

Seis tentativas preliminares ficaram fora da tabela. Houve tempos limite na captura de imagem e em dois toques, e uma espera por um painel que já tinha dado lugar ao fim da partida. Noutra tentativa, o controlador leu a lista do primeiro escrutínio antes de receber as opções do desempate e tentou tocar num candidato já ausente. Numa sexta tentativa, a abertura da votação só chegou depois de o controlador procurar o próximo botão do dia. Reduzimos a carga de captura, ajustámos as esperas e passámos a verificar novamente o fim de jogo e a transição de todos os eleitores para o desempate. Cada linha corresponde a uma sala concluída com histórico exportado. Os registos privados ficaram fora do Git.

Para repetir os cenários de regressão, usar as [instruções dos testes mobile](UI-MOTION-QA.md). A tabela descreve uma campanha local com distribuição aleatória de papéis. Os perfis temporários e o controlador das 15 partidas não fazem parte do CI.
