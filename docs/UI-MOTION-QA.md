# Interações e votos divididos · 12 de dezembro de 2026

A versão da interface `c29b713` inclui as correções do [primeiro ensaio](UI-20-AGENTS-QA.md) e cinco melhorias de interação. As regras do servidor mantêm-se.

| Interação | Comportamento | Verificação |
| --- | --- | --- |
| Mudança de fase | A fase e o número da ronda ocupam uma linha estável acima do nome da sala. O texto muda com uma transição de opacidade de 150 ms. | A posição vertical da área de jogo não mudou ao passar do lobby à noite em 320 × 568. |
| Voto diurno | O resumo junto ao botão identifica a seleção e o voto em vigor. A partir de 540 px de altura acompanha a deslocação. Em alturas menores fica no fluxo para deixar espaço aos nomes. | O último candidato é selecionável. A confirmação fica acima da navegação. Mudar um voto não aumenta o número de votantes. |
| Cupido | Um fio dourado com coração liga os dois nomes na revisão privada durante 220 ms. | Voltar à escolha remove a ligação. Foi registada uma animação por partida. |
| Alcateia | Apenas a linha alterada recebe destaque durante 150 ms. O consenso identifica o alvo e as confirmações em falta. | Forçámos uma mudança de alvo após a primeira confirmação. As confirmações voltaram a zero e o painel exigiu novo consenso. |
| Caçador | O selo aparece durante 180 ms no recibo depois da confirmação definitiva. | O selo não existe antes de confirmar. Continua visível sem animação quando o dispositivo pede movimento reduzido. |

## Duas partidas, 20 jogadores e narrador

O ensaio usou 21 sessões de Chromium com toque em 320 × 568, 375 × 667, 390 × 844 e 412 × 915. Cada agente recebeu a sua carta na primeira partida e definiu prioridades próprias. O controlador aplicou as decisões pelos botões da app, sem injetar votos no servidor. As propostas de debate foram simuladas fora da app. A repetição reutilizou os mesmos planos com nova distribuição de cartas e com o espaço entre o resumo e a navegação corrigido. Não foram 20 iPhones físicos nem 20 debates livres em cada ronda.

- Quatro jogadores mantiveram a prioridade pessoal e quatro alternaram entre essa prioridade e o candidato mais proposto.
- Cinco seguiram o mais proposto e três optaram pelo segundo mais proposto, quando disponível.
- Quatro rodaram a prioridade de dia para dia. Em desempate cada jogador escolheu pela sua ordem entre os candidatos possíveis.

| Medida | Sala 351103 | Sala 441065 |
| --- | ---: | ---: |
| Noites | 10 | 9 |
| Votações diurnas, incluindo desempates | 10 | 9 |
| Votações com mais de um alvo | 10 | 9 |
| Votos diurnos | 105 | 101 |
| Seleções da alcateia | 33 | 48 |
| Confirmações da alcateia | 22 | 30 |
| Respostas a poderes | 12 | 14 |
| Registos no histórico | 277 | 290 |

Na primeira partida, oito pessoas receberam votos no dia 1. Hélder recebeu sete e Gabi seis. No dia 8, Tomás e Ana empataram com dois votos cada e o desempate terminou em 3–2. Na décima noite, Sofia escolheu Olga, o Caçador. Olga levou consigo Sofia, o último Lobo. Não houve sobreviventes.

Na segunda partida, o dia 6 terminou com empate entre Sofia e Pedro, primeiro 3–3 e depois 4–4. A mesa não tinha Insígnia. No primeiro escrutínio, Vera recebeu os dois votos restantes. No segundo, só Sofia e Pedro podiam ser escolhidos. O empate persistiu e a aldeia não eliminou ninguém, como prevê a página 28 do livro de regras. Com Insígnia, o portador teria decidido logo no primeiro empate. [Testes para os dois casos](../tests/game.test.js#L294). A alcateia venceu na nona noite com Elsa, Pedro e Sofia vivos.

Os dois históricos terminaram com `complete: true`. Em ambas as partidas, o registo de animações captou as transições, os destaques da alcateia, o fio e o selo. P06 tinha movimento reduzido e não registou nenhuma destas animações. As capturas e os ficheiros `history.json` e `motion.json` ficaram localmente em `output/diverse/` e `output/repeat20/`.

## Repetir os testes de interface

Com Node 24, o build atual e um servidor local descartável, executar os dois cenários em separado. Definir `CHROME_PATH` se o Chromium não estiver instalado no caminho esperado pelo Playwright.

```sh
npm run build
PORT=3058 DATA_DIR=tmp/mobile-regression npm start
# Noutro terminal
BASE_URL=http://127.0.0.1:3058 node tests/ui/motion-flow.mjs
BASE_URL=http://127.0.0.1:3058 node tests/ui/badge-flow.mjs
```

O primeiro cenário cria uma sala e oito jogadores pela interface para testar os poderes, o cabeçalho, o consenso e o movimento reduzido. O segundo prepara a mesa por WebSocket e valida a carta, a votação, o desempate e a exportação em Chromium. Estes cenários complementam o CI e o [XCTest de Safari](MOBILE-QA.md).
