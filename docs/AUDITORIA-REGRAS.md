# Comparação com o livro de regras

Revisão de 8 de dezembro de 2026. Fonte: [livro distribuído com a aplicação](../public/assets/livro-regras.pdf), páginas impressas 6–33 e ordem de chamamentos da p. 36. Comparação com `server/game.js`, `server/pack.js`, `server/badge-election.js`, `server/audit.js`, descrições/GUI e testes. Não se usaram regras de outras edições de Werewolf.

## Resultado e limites

Foram corrigidas sete diferenças verificáveis entre a implementação e o livro. A suite tem **129 testes aprovados**, incluindo 24 novos cenários baseados no livro; sete testes novos reproduziram falhas antes das primeiras correções. O build e as duas integrações do ZIP Azure também passaram. Os testes anteriores que exigiam prolongar o jogo com Judas ou ocultar as vítimas à Bruxa depois de gastar a cura foram corrigidos: testes existentes não são a autoridade sobre as regras.

Esta revisão não demonstra todas as combinações possíveis. Os quatro grupos de interpretações abaixo foram aprovados explicitamente pelo utilizador em 8 de dezembro de 2026 e estão implementados e cobertos por testes. São esclarecimentos adotados pela aplicação, não texto oficial do autor. Produção no Azure não foi alterada.

## Diferenças corrigidas

| Regra | Antes | Agora | Livro |
|---|---|---|---|
| Fim com Judas | Só restavam Lobos, mas o Judas impedia o fim | A alcateia vence ao eliminar o último Aldeão; Judas fica excluído. Judas sozinho vence individualmente; casal tem precedência | 9, 29 |
| Alcateia indecisa | Narrador ficava bloqueado até haver unanimidade | Pode encerrar a caçada sem ataque quando não há consenso; não pode escolher uma vítima nem sobrepor-se a consenso existente | 33 |
| Informação do Javali | Farejava antes do disparo do Caçador ao amanhecer | Anúncio após resolver mortes e ações pendentes, usando os vizinhos sobreviventes | 25–27 |
| Modelo do Menino Selvagem | Continuava associado após maldição do Alfa | A maldição remove o Modelo e mantém o jogador Lobo | 14 |
| Resultado do Inquisidor | Não recebia confirmação privada imediata | Recebe o resultado da acusação, sem o revelar aos outros antes do amanhecer | 24 |
| Informação da Bruxa | Gastar a cura removia também a consulta das vítimas | Continua a ver as vítimas dos Lobos; a poção usada não pode voltar a ser utilizada. Mortes pelo Judas e vítimas convertidas pelo Alfa não são indicadas | 23 |
| Revelação da Herdeira | Aceitava a carta sem anúncio público da sua revelação | O registo público identifica quem revelou ser a Herdeira. Recusar mantém a identidade secreta | 12, 28 |

## Matriz de verificação

“Conferido” significa comparação do comportamento principal com o texto; não equivale a prova de todas as interações. Os casos especiais não resolvidos são discriminados na secção seguinte.

| Área/personagem | Comportamento conferido | Páginas |
|---|---|---|
| Participantes e Narrador | 8–25 jogadores, Narrador separado e sem carta de personagem | 8, 19–20 |
| Baralho | Uma carta por jogador; apenas com Ladrão acrescentam-se dois Aldeões antes de baralhar, ficando duas cartas aleatórias em reserva | 13, 20 |
| Quantidade de Lobos | 2 para 8–11; 3 para 12–16; 4 para 17–20; 5 para 21–25. Inclui os Lobos especiais e a reserva | 19 |
| Modos | Iniciante com Vidente, Aldeões e Lobecos; Normal limita especiais; Avançada disponibiliza todas. Recomendações de equilíbrio não foram convertidas em proibições | 16–19 |
| Compatibilidade | Careto/Menino Selvagem excluem-se; Lobo Vermelho exige 15 jogadores | 11, 18 |
| Ordem | Preliminares e chamadas normais na ordem do livro; cura/veneno e prisão/imunidade são subetapas da mesma personagem | 20–25, 36 |
| Chamamentos sem personagem/poder | Mantidos mesmo com cartas na reserva ou poderes gastos; indisponibilidade visível apenas em privado | 33 |
| Lobecos | Decisão da alcateia apenas entre Lobos vivos; alvos não podem ser Lobos | 8, 22 |
| Alfa | Uma conversão por partida, substitui a morte da alcateia, preserva poder da vítima | 8–9, 22–23 |
| Vermelho | Ataque adicional contra não Lobos, perdido após morte de um Lobo | 9 |
| Judas | Ataca outro Lobo, opcionalmente; vitória individual/casal e exclusão dos pontos de equipa | 9, 29–31 |
| Vidente | Resultado Lobo/Aldeão, incluindo conversões; nunca revela subtipo | 10, 23 |
| Bruxa | Duas poções de uso único, ambas na mesma noite, autocura; cura não apaga veneno ou morte pelo Judas | 11, 23 |
| Poderes após morte | Da Vidente em diante, personagem ameaçada por morte não curada não atua; inclui desgosto | 22 |
| Caçador | Disparo obrigatório se houver alvo, após morte diurna/noturna/desgosto; resolve antes do fim | 11, 25 |
| Careto | Troca duas cartas, incluindo a própria; morte permanece ligada ao jogador; maldição também; poderes renovados e Careto não reutilizado | 11, 25–26 |
| Cupido | Duas pessoas distintas, pode incluir-se; só identidade do par; desgosto e vitória apenas a dois | 11–12, 21–22, 29 |
| Herdeira | Decisão antes da revelação; bloqueada se Lobo/apaixonada; recebe informação conhecida e estado dos poderes | 12, 28 |
| Inquisidor | Uma acusação; bloqueado se Lobo; número de alvos/limiar por quantidade de Lobos, vitória da Aldeia ou morte por falha. Contagem atual conforme interpretação aprovada abaixo | 12–13, 24 |
| Javali | Vizinhos vivos, não conta consigo mesmo se for Lobo; anúncio depois das eliminações | 12–13, 27 |
| Ladrão | Consulta privada da reserva; troca facultativa, obrigatória com dois Lobos; mantém duas cartas em reserva após a troca | 13, 20 |
| Médium | A partir de N2; uma letra enviada pelo executado pela Aldeia no dia anterior, apenas ao Médium | 13, 25 |
| Menina | Narrador regista que foi vista; substitui a vítima da caçada; espreitar depende da mesa física. Cura/conversão conforme interpretação aprovada abaixo | 13, 26 |
| Menino Selvagem | Modelo privado; não pode votar nele enquanto Aldeão; conversão quando morre; vitória por sobrevivência | 14, 26, 29 |
| Polícia | Prisão e imunidade, uma vez cada; pode usar ambas e escolher-se; restrições na votação e anúncio público | 14, 27 |
| Raposa | Investiga o centro e vizinhos vivos, incluindo-se se desejar; perde poder se não encontrar Lobo | 14–15, 24 |
| Ratazana | Morte noturna infeta primeiro Lobo à esquerda; morre antes da caçada seguinte; morte diurna não infeta. Infeção precede conversão do Menino quando a Ratazana é o Modelo | 14–15, 23, 26 |
| Insígnia | Eleição por maioria relativa; voto duplo; desempate pelo portador; sucessor escolhido pelo portador morto | 15, 27–28 |
| Votação | Mais votado eliminado; empate sem Insígnia repete votação, incluindo empatados; segundo empate não elimina | 28 |
| Bêbado | Vitória exclusiva na primeira execução pela Aldeia; apaixonado não vence desse modo | 10, 28–29 |
| Informação pública | Mortes/identidade/equipa reveladas no anúncio; causas privadas durante a partida, exceto anúncio de desgosto previsto no livro | 25–26 |
| Pontuação | Valores da tabela inspecionada visualmente; testes dos nove exemplos oficiais, incluindo os dois membros do casal no exemplo 9 | 30–32 |

Testes principais: `tests/rules-book.test.js`, `tests/game.test.js`, `tests/powers.test.js`, `tests/badge-history.test.js`, `tests/final-sequence.test.js` e integrações WebSocket.

## Interpretações aprovadas e implementadas

Aprovadas explicitamente pelo utilizador em 8 de dezembro de 2026, antes da implementação. Estas decisões fecham os quatro grupos pendentes; não são apresentadas como regras explicitamente publicadas pelo autor.

1. **Inquisidor — Lobos vivos no momento da acusação.** Conta Lobos naturais, convertidos e amaldiçoados efetivamente vivos, excluindo cartas da reserva, eliminados e vítimas com morte já pendente após a Bruxa (incluindo desgosto). Um Lobo exige um alvo/acerto; dois ou três exigem dois alvos/acertos; quatro ou mais exigem três alvos e pelo menos dois acertos. A extensão acima de cinco Lobos é um esclarecimento aprovado. Com zero Lobos elegíveis não há acusação; o chamamento mantém-se. O número de alvos transmite uma indicação privada da quantidade de Lobos ao Inquisidor, consequência aceite desta interpretação. Os restantes jogadores não recebem essa informação.
2. **Menina vista — conservar a origem do ataque.** Se substituir a vítima da alcateia, pode ser curada pela Bruxa ou convertida pelo Alfa. Se substituir a vítima do Vermelho, pode ser curada, mas o Alfa não atua sobre esse ataque. Se for apanhada pelo Judas, não pode ser curada. A vítima originalmente escolhida é poupada àquele ataque.
3. **Herdeira/Caçador — poderes independentes.** O Caçador executado dispara uma vez. A Herdeira recebe a personagem e só dispara quando morrer. Se o Caçador a escolher como vítima, resolve-se também o disparo dela antes de anunciar o vencedor. A herança não apaga o poder de morte do executado.
4. **Finais e prioridade.** Sem sobreviventes, não há vencedores, salvo uma condição explícita de vitória especial já determinada, como a acusação correta do Inquisidor. O Bêbado não apaixonado que cumpre o objetivo na primeira votação vence sozinho: o Menino Selvagem sobrevivente não é acrescentado aos vencedores. O Bêbado apaixonado continua sujeito ao objetivo do casal. A vitória por sobrevivência do Menino mantém-se nos outros finais aplicáveis.

Testes em `tests/rules-book.test.js`: quantidades de um a seis Lobos, reserva/conversões/mortes, limiar de acertos, ausência de Lobos, Menina por origem de ataque, disparos encadeados de Caçador/Herdeira, exclusividade do Bêbado e vitória especial com zero sobreviventes. `tests/final-sequence.test.js` mantém o cenário completo de zero sobreviventes sem vitória especial.

## Adaptações da aplicação e intervenção do narrador

- O empate técnico exige confirmação do narrador e avisa sobre poderes/Insígnia que ainda podem alterar o resultado. O livro dá um exemplo, não um algoritmo completo para todas as combinações. O motor não termina automaticamente apenas por paridade.
- Empates na eleição da Insígnia repetem a eleição entre empatados; o livro define maioria relativa mas não especifica esse empate.
- O anel de vizinhança usa a ordem dos participantes, considerando o próximo índice como a esquerda. O narrador deve fazer a ordem de entrada coincidir com a mesa; uma ordem física diferente altera Javali, Raposa e Ratazana.
- A Menina espreita na mesa física; mortos e presos devem respeitar as restrições de comunicação. A aplicação não controla conversa oral ou canais externos.
- Pontos de denúncia da Menina dependem de apreciação do narrador; a revisão de pontos no final já permite esse registo. O motor não infere denúncias de votos.
- Notas persistentes, confirmação privada das escolhas, contagem visível de votos, repetição de animações e resumo pós-jogo são recursos digitais. Nunca devem revelar durante a partida informação secreta de outra personagem.

## Condição para próximas alterações

Cada alteração às regras deve indicar a página de referência, um cenário reproduzível e um teste que distinga o comportamento correto do incorreto. Feedback dos agentes pode orientar apresentação, mas não substituir o livro. Uma variante deve ser identificada separadamente e não ativada por defeito. Os quatro grupos identificados nesta auditoria estão fechados pela aprovação acima. Novas ambiguidades devem voltar a ser documentadas e esclarecidas; não presumir que os testes demonstram todas as combinações possíveis.
