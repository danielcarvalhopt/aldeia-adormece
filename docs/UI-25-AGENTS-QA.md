# Partida completa pela interface com 25 agentes

Concluída em 10 de dezembro de 2026: **vitória da aldeia após cinco noites e cinco votações**, com 15 sobreviventes. Participaram 25 agentes independentes e um narrador em 26 sessões de navegador, com viewport mobile de 390 × 844.

Foram registados **101 votos diurnos**, 15 confirmações da alcateia e 217 decisões aceites pela aplicação. O resultado final foi verificado nas 26 sessões. As correções foram posteriormente **publicadas no Azure em 10 de dezembro de 2026**, na versão `e9ee8e0`. Ver [deployment e verificações públicas](DEPLOYMENT.md).

## Método e limites

Cada agente recebeu apenas a captura e os controlos do seu próprio ecrã, a sua memória e a conversa pública da mesa. Decidiu autonomamente e pediu cliques. Como o navegador não estava disponível nos agentes secundários, o narrador executou esses cliques no navegador real e devolveu as capturas. Não foram enviados comandos de jogo diretamente por HTTP ou WebSocket.

As sessões usaram origens locais distintas, encaminhadas por TCP para o mesmo servidor, para isolar o armazenamento dos jogadores. A versão testada é um build de produção local. A conversa presencial foi representada por um ficheiro público; não é uma função de chat da aplicação.

Esta execução valida a interface em viewport mobile no navegador disponível. **Não é uma nova execução de Safari/iOS, teclado virtual, dispositivos físicos ou medição de desempenho das animações.** Foram observadas transições de fase, revelação de cartas, seleção e confirmação; não foi gravado um novo vídeo. A eleição da Insígnia e personagens que não estavam ativas nesta partida não foram exercitadas aqui; mantêm os testes anteriores.

## Decisões principais

| Ronda | Noite | Votação e consequências |
| --- | --- | --- |
| 1 | Cupido uniu Carla e Hugo; ambos reconheceram o par. A alcateia mudou um voto de Bruno para Alice e confirmou 5/5. A Bruxa curou Alice e guardou veneno. A Vidente investigou Miguel. | João recebeu 20 votos, Tiago 4 e Zé 1. João, Caçador, escolheu Zé, reviu e confirmou o disparo. O narrador aplicou a morte apenas depois da confirmação. |
| 2 | Quatro lobos chegaram a consenso sobre Bruno. A cura já estava gasta; a Bruxa guardou veneno. A Vidente descobriu que Úrsula era Lobo. Bruno morreu. | Duarte revelou publicamente a investigação. Úrsula recebeu 18 votos e Duarte 4; Úrsula foi eliminada. |
| 3 | Três lobos confirmaram Duarte. O narrador manteve o guião das personagens indisponíveis. Duarte morreu. | Após consultar os papéis publicamente revelados, os agentes questionaram as defesas anteriores. Tiago recebeu 12 votos, Óscar 5 e César 3. Tiago foi eliminado. |
| 4 | Óscar e Beatriz confirmaram Miguel, anteriormente inocentado pela Vidente. | Óscar recebeu 17 votos e Beatriz 1. Óscar foi eliminado. |
| 5 | Beatriz, última loba, escolheu César e confirmou. | Beatriz recebeu 15 votos e Alice 1. A aldeia venceu, com 15 vivos e 10 eliminados. |

As decisões foram influenciadas pela conversa e pelas informações visíveis a cada agente. O narrador não lhes forneceu as identidades secretas dos restantes jogadores.

## Problemas corrigidos

| Problema observado | Correção e validação |
| --- | --- |
| Aviso animado sobrepunha título e código da sala. | No mobile ocupa uma linha própria. Verificado no narrador e pelos jogadores nas mudanças de fase. |
| Confirmação da alcateia distante numa lista de 25 pessoas. | Movida para junto dos votos; quando ativa acompanha o scroll dentro do painel. Beatriz verificou confirmação e último alvo inteiramente acessíveis na quinta noite. Não fica sobreposta à lista depois de bloqueada. |
| Guardar a poção exigia percorrer a lista e rever uma seleção vazia. | Botão explícito «Guardar a poção», conservando revisão e confirmação definitiva. Bruxa confirmou o percurso e o scroll da revisão. |
| Temporizador do debate anterior reaparecia terminado no dia seguinte. | Limpo ao abrir votação, iniciar noite e amanhecer. Verificado no terceiro dia; regressão automatizada cobre também salas persistidas antigas. |
| Hover dourado podia parecer voto selecionado; faltava estado acessível. | Hover neutro nos alvos não selecionados; `aria-pressed` no voto diurno. Verificado pela árvore de controlos e pela última loba. |
| Aviso de eliminação ficava abaixo da carta grande. | Estado de eliminação e regra de silêncio aparecem primeiro. Vidente eliminada confirmou a leitura sem scroll. O Caçador conserva prioridade para a sua ação pendente. |
| Nomes e papéis dos mortos tinham contraste demasiado baixo. | Removida a opacidade do bloco de texto; apenas o avatar é esbatido, com indicação explícita «Eliminado». Verificado na mesa pública. |
| Fechar uma votação anunciava incorretamente «A aldeia acorda». | Mensagem distingue fim de votação de amanhecer. Coberta por teste de regressão da mensagem; o ramo de fim de votação não voltou a ocorrer visualmente após esta última correção, pois a votação seguinte terminou a partida. |
| Apaixonados sobreviventes apareciam sem «Vencedor», sem explicação. | Resultado explica o objetivo do casal e identifica os apaixonados. Validado por três agentes e nas 26 sessões. Novo teste garante que o vínculo só se torna público depois do fim. |

Não se confirmou um defeito de scroll na abertura da votação: algumas capturas junto das cartas resultavam da consulta explícita feita durante o teste. O disclosure de informações secretas também abriu corretamente; a representação `generic` da ferramenta não demonstrava, por si só, um defeito de acessibilidade.

## Outros percursos verificados

- Entrada dos 25 jogadores, revelação/ocultação da carta e consulta de descrições.
- Catálogo de cartas, mesa pública e resultado privado da Vidente.
- Votos divergentes, mudança de alvo, consenso e bloqueio apenas após todas as confirmações; redução da alcateia de cinco jogadores até um.
- Revisão das escolhas do Cupido, Bruxa, Vidente e Caçador; confirmação separada dos apaixonados.
- Narrador com personagens, causas de morte, autores das eliminações, poderes gastos e guião em cada etapa.
- Rascunho de notas preservado ao mudar de separador e gravação confirmada.
- Recuperação após reinícios do servidor e recarregamento das 26 sessões, mantendo identidades, sala, decisões e resultado.
- Consulta de cartas após o fim e exportação JSON pelo botão da aplicação.

## Validação técnica e evidência

**91 testes passaram**, incluindo três regressões novas: temporizador entre fases, mensagem após votação e privacidade do vínculo dos apaixonados. Build de produção e `git diff --check` sem erros. A leitura dos erros de consola das 26 sessões, após concluir a partida, não devolveu erros.

- [Histórico completo exportado pela interface — 217 decisões](../output/ui25/history.json)
- [Conversa pública dos agentes](../output/ui25/discussion.jsonl)
- [Resultado final no narrador](../output/ui25/frames/host-end.jpg)
- [Confirmação junto do último alvo da alcateia](../output/ui25/frames/p24-pack-confirm-scroll-fixed.jpg)
- [Revisão do disparo do Caçador](../output/ui25/frames/p10-hunter-review.jpg)
- [Revisão de guardar a poção](../output/ui25/frames/p02-save-potion-review.jpg)
- [Aviso de eliminação corrigido](../output/ui25/frames/p04-eliminated-fixed.jpg)
- [Contraste da mesa corrigido](../output/ui25/frames/p04-roster-contrast-fixed.jpg)

Capturas e pedidos intermédios permanecem em `tmp/ui25/` no ambiente local. A exportação não contém credenciais de sessão. Os participantes têm nomes fictícios de teste.
