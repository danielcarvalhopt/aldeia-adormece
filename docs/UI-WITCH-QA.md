# A Bruxa, a votação e o fim da partida

12 de dezembro de 2026 · [Versão 9c621e1](https://github.com/danielcarvalhopt/aldeia-adormece/commit/9c621e10863676fa120c770b9f71259f23268f26) · [CI 49029306905](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/49029306905)

## O que diz o livro

Na página 11 do livro de regras fornecido, a Bruxa pode usar as duas poções na mesma noite, uma vez por partida cada, e pode curar-se. Na página 23, a instrução de narração permite ressuscitar a vítima e refere eliminar «outro jogador» com o veneno. Interpretámos «outro» como alguém diferente da pessoa acabada de curar. O livro não apresenta um exemplo explícito da tentativa de aplicar as duas poções à mesma pessoa.

A [série anterior](UI-15-GAMES-QA.md) teve duas escolhas contraditórias, nas partidas 4 de 18 e de 25 jogadores. Agora o servidor consulta o registo de cura da ronda, exclui o alvo da lista do veneno e rejeita a escolha mesmo se chegar de uma interface antiga. A Bruxa vê em privado quem curou e pode guardar o veneno. Uma cura de outra noite não protege hoje. Os [testes do motor](../tests/powers.test.js) cobrem autocura, cura de terceiros, persistência, rejeição de um alvo inválido e uso legal das duas poções.

## As cinco alterações e o que medimos

1. **Bruxa.** Houve 12 curas e 4 envenenamentos. A Bruxa guardou a cura 14 vezes e o veneno 46 vezes. As escolhas de revisão e os históricos coincidiram por ronda, pessoa, poção e alvo. Nas 12 ocasiões em que a escolha do veneno se seguiu a uma cura na mesma noite, o nome curado apareceu no lembrete e ficou fora dos alvos. Nenhuma aplicação dupla à mesma pessoa.
2. **Narrador.** No telemóvel a mesa completa fica no separador próprio e no atalho com os totais. A votação mostra o progresso e permite consultar quem falta. Quando todos tinham votado, com a contagem detalhada fechada, a maior altura do conteúdo medida nas mesas de 25 foi 758 px. Na série anterior chegou a 6 066 px. Os dois ensaios usaram 375 × 667 no narrador, com distribuições diferentes. Continua a ser possível precisar de deslocar a página.
3. **Desempate.** Houve 12 segundas votações e 7 empates persistentes. O aviso identifica os candidatos e o novo escrutínio limpa a seleção. O [teste mobile](../tests/ui/motion-flow.mjs) força dois resultados de 3–3, verifica a lista de dois nomes, o botão inicialmente desativado e os seis sobreviventes após a segunda votação.
4. **Confirmação.** Em 1247 seleções, a margem mínima medida entre o painel de confirmação e a navegação foi 14 px. A série anterior tinha 362 medições sem margem. Nenhuma das 2159 medições registou transbordo horizontal.
5. **Animações.** Monitorizámos a balança do desempate, o frasco ao usar a poção, o olho da Vidente e a revelação faseada das cartas no final. Os registos incluíram 91 inícios da balança, 16 do frasco, 45 do olho e 5065 de cartas finais, somando os ecrãs. Cada sessão do lugar 6 usou movimento reduzido e não emitiu os eventos monitorizados. A contagem não mede a fluidez em hardware real.

## As 15 partidas da versão final

Cada linha corresponde a um histórico completo. As votações incluem os desempates. A coluna da Bruxa indica quantas vezes guardou e usou uma poção. A última coluna inclui ações do narrador e resultados.

| Jogadores | Partida | Resultado | Ronda | Votações | Repetições | Guardar / usar | Decisões |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 8 | 1 | O amor venceu. | 3 | 3 | 0 | 3 / 1 | 75 |
| 8 | 2 | A aldeia ficou em silêncio. | 4 | 4 | 1 | 2 / 0 | 79 |
| 8 | 3 | A aldeia está a salvo. | 2 | 2 | 0 | 3 / 1 | 59 |
| 8 | 4 | A alcateia venceu. | 3 | 3 | 1 | 3 / 2 | 76 |
| 8 | 5 | A aldeia ficou em silêncio. | 4 | 3 | 0 | 3 / 1 | 84 |
| 18 | 1 | A alcateia venceu. | 9 | 9 | 1 | 4 / 1 | 254 |
| 18 | 2 | A aldeia está a salvo. | 6 | 6 | 0 | 2 / 2 | 194 |
| 18 | 3 | A alcateia venceu. | 8 | 10 | 2 | 7 / 1 | 267 |
| 18 | 4 | A aldeia ficou em silêncio. | 10 | 13 | 4 | 2 / 2 | 277 |
| 18 | 5 | A alcateia venceu. | 7 | 8 | 1 | 7 / 1 | 244 |
| 25 | 1 | A alcateia venceu. | 11 | 10 | 0 | 11 / 1 | 403 |
| 25 | 2 | A alcateia venceu. | 10 | 10 | 1 | 2 / 0 | 378 |
| 25 | 3 | A alcateia venceu. | 12 | 11 | 0 | 6 / 1 | 376 |
| 25 | 4 | A alcateia venceu. | 11 | 11 | 1 | 3 / 2 | 390 |
| 25 | 5 | A alcateia venceu. | 11 | 10 | 0 | 2 / 0 | 322 |

A alcateia venceu nove partidas, incluindo as cinco de 25. A aldeia venceu duas, os Apaixonados uma e três terminaram sem sobreviventes. Os agentes da alcateia usavam um mecanismo de compromisso programado. Não se pode extrapolar esta taxa de vitória para mesas humanas.

A primeira mesa de oito terminou com Ana (Lobeco) e Cátia (Vidente) como casal vencedor. Na segunda, um empate persistente deixou os dois últimos jogadores vivos até à noite. A alcateia eliminou Elsa, o Caçador, que levou Fábio consigo. Não houve sobreviventes.

A alcateia tomou 111 decisões, 50 das quais passaram por votos divergentes. Verificámos que as 329 confirmações coincidiram com os últimos votos e com o alvo unânime. A aldeia registou 1247 votos em 113 escrutínios.

## Método e limites

Cinco partidas por dimensão, com um narrador adicional por sala. Usámos 25 perfis de agentes programados, rodados entre partidas, com propostas de debate simulado e compromisso pelo alvo mais proposto se os lobos continuassem divididos. A criação, entradas, escolhas, confirmações, avanços e exportações passaram pelos controlos da aplicação. Os 255 lugares e os 15 narradores abriram sessões independentes de Chromium com toque em 320 × 568, 375 × 667, 390 × 844 ou 412 × 915. Estes resultados não caracterizam o equilíbrio entre jogadores humanos.

As primeiras versões de teste mostraram um aviso duplicado de desempate e uma animação genérica a sobrepor-se à da Vidente. Corrigimos ambos e excluímos essas versões da tabela. Todos os ecrãs contabilizados carregaram `index-BtEElzyX.js`. Comparámos os diretórios locais do servidor e da interface com o ZIP do CI. A campanha decorreu localmente. Uma tentativa de 25 jogadores terminou no controlador, que procurou o próximo botão antes de receber a nova noite. A repetição aguardou explicitamente a fase e começou numa nova sala. Os perfis temporários e históricos privados ficaram fora do Git. Ver [testes reproduzíveis](UI-MOTION-QA.md#repetir-os-testes-de-interface) e [validação no Azure](DEPLOYMENT.md).

### Repetir os casos controlados

Com o servidor local descartável em execução e Chromium configurado, executar os dois cenários em separado. O primeiro guarda as poções e testa o desempate. O segundo cura o Caçador, verifica a sua ausência na lista de veneno, escolhe outra vítima e confirma que o Caçador pode votar.

```sh
BASE_URL=http://127.0.0.1:3058 node tests/ui/motion-flow.mjs
QA_USE_POTIONS=1 BASE_URL=http://127.0.0.1:3058 node tests/ui/motion-flow.mjs
```
