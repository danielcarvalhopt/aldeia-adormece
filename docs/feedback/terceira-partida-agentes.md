# Terceira partida — alterações, validação e feedback dos agentes

8 de dezembro de 2026. **Aldeia vencedora no Dia 3**, quatro sobreviventes: Clara, Eva, Hugo e Inês. Sala local **253793**, modo Normal, nove jogadores e um narrador/coordenador. O servidor aceitou **71 decisões oficiais** antes do reinício.

## Método e limites

Nove agentes independentes receberam contextos isolados e jogaram Alice, Bruno, Clara, Diogo, Eva, Filipe, Graça, Hugo e Inês. O agente principal foi narrador e operador. As decisões dos jogadores foram transmitidas a nove clientes WebSocket distintos no servidor local da aplicação; não foram substituídas por uma estratégia automática. A distribuição foi feita pelo jogo. Houve debate, defesa, retratações e recolha separada de votos; resultados definitivos só foram retransmitidos após o apuramento.

Os jogadores receberam estados narrados e apenas a informação privada permitida, incluindo o parceiro da alcateia. Papéis dos mortos foram partilhados conforme a projeção pública do servidor. Não consultaram ficheiros, segredos alheios ou UI. O feedback deles é conceptual e sobre a experiência narrada; não prova qualidade visual. A inspeção visual foi feita separadamente pelo coordenador em Chrome desktop e viewports estreitos. Não houve ensaio num telemóvel físico nem estudo com pessoas.

O coordenador teve um desvio de transmissão: chamou «Lobeco» ao resultado cuja nota privada literal era «Filipe é Lobo». Corrigiu a formulação junto do agente e registou o incidente. Na N3, Diogo indicou intenção de investigar Graça, mas a app não disponibilizou ação por estar marcado como vítima; não foi registada investigação e nenhum resultado foi inventado ou transmitido aos vivos. Não confundir intenção com ação aceite.

## Papéis e decisões

| Jogador | Papel   | Percurso                                                                                                                  |
| ------- | ------- | ------------------------------------------------------------------------------------------------------------------------- |
| Alice   | Bruxa   | Curou Clara na N1; guardou veneno nas N1/N2; morreu na N2. Mudou voto provisório de Filipe para Bruno após retratação.    |
| Bruno   | Aldeão  | Votou Filipe; eliminado no D1 por 8–1.                                                                                    |
| Clara   | Aldeão  | Salva e investigada na N1. Votou Bruno, Filipe e Graça. Sobreviveu.                                                       |
| Diogo   | Vidente | Investigou Clara e Filipe; revelou resultados no D2. Morreu na N3 antes de investigar.                                    |
| Eva     | Caçador | Votou Bruno, Filipe e Graça; sobreviveu, sem disparar.                                                                    |
| Filipe  | Lobeco  | Com Graça escolheu Clara e Alice. Acusou Inês, retratou-se e votou Bruno; no D2 defendeu-se e votou Diogo. Eliminado 6–1. |
| Graça   | Lobeco  | Apoiou eliminação do parceiro no D2, matou Diogo N3. Retirou acusação a Hugo e votou Eva no D3. Eliminada 3–2.            |
| Hugo    | Aldeão  | Votou Bruno e Filipe. No D3 mudou para Eva após Graça se retratar. Sobreviveu.                                            |
| Inês    | Aldeão  | Contestou critérios desiguais. Votou Bruno, Filipe e Graça. Sobreviveu.                                                   |

| Momento | Resultado confirmado                                                                             |
| ------- | ------------------------------------------------------------------------------------------------ |
| N1      | Clara escolhida pela alcateia e salva por Alice; Diogo soube «Clara é Aldeão». Sem vítimas.      |
| D1      | Bruno 8, Filipe 1. Bruno eliminado.                                                              |
| N2      | Alice morta; Diogo soube «Filipe é Lobo».                                                        |
| D2      | Filipe 6, Diogo 1. Filipe eliminado.                                                             |
| N3      | Diogo morto; não houve investigação concluída.                                                   |
| D3      | Graça 3, Eva 2. Último Lobo eliminado; vitória da Aldeia.                                        |
| Repetir | Sala voltou a lobby, modo Normal, Vidente/Bruxa/Caçador, mesmos nove nomes e sem papéis antigos. |

## Feedback individual

Síntese fiel das respostas; as prioridades são propostas dos agentes, não defeitos automaticamente confirmados.

| Agente | Proposta e benefício                                                                                         | Aceitação sugerida                                                                                                      | Verificação do coordenador                                                                                                                                                                           |
| ------ | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alice  | P1: histórico privado de poções, para recordar a cura de Clara. P2: rever voto após informação nova.         | Mostrar recurso usado, alvo e noite; permitir alterar voto aberto e confirmar alvo atual.                               | Alterar voto já existe (`Atualizar voto`). Falta avaliar um histórico privado estruturado das poções.                                                                                                |
| Bruno  | P1: acompanhar acontecimentos públicos depois de morrer. P2: guardar justificações e evolução das suspeitas. | Eliminado consulta fases e votos já revelados sem segredos; revisão final inclui motivo registado.                      | A ausência de atualizações ao agente morto foi também uma limitação deste ensaio. Não prova que a UI deixe de atualizar. Falas livres não são registadas automaticamente.                            |
| Clara  | P1: histórico de acusações e retratações. P2: separar alegações de revelações oficiais.                      | Consultar por jogador/dia e rotular «Diogo declarou» separadamente de informação revelada pelo jogo.                    | Melhoria nova de produto; nunca confirmar alegações privadas durante o debate.                                                                                                                       |
| Diogo  | P1: resultado literal no histórico privado. P1: explicar que morte impediu ação.                             | Alvo/noite/texto original; após revelação, dizer que nenhuma investigação foi concluída.                                | As notas privadas já conservam o resultado literal; o erro «Lobeco» foi do coordenador. Melhorar metadados/clareza é distinto de corrigir resultado. Não avisar da morte antes do momento permitido. |
| Eva    | P1: histórico de falas/votos/revelações. P1: instrução privada explícita do disparo.                         | Consulta cronológica pública; escolha do Caçador resolve antes do vencedor e zero sobreviventes termina sem vencedores. | Fluxo do disparo já implementado e coberto pelo cenário completo separado. Eva não o experimentou nesta partida.                                                                                     |
| Filipe | P1: histórico para avaliar coerência. P2: alegações sem selo oficial.                                        | Consultar D1 no D2 sem decisões privadas; só confirmar papel quando permitido pelas regras.                             | Nova funcionalidade de registo de declarações; preservar possibilidade de blefe.                                                                                                                     |
| Graça  | P1: histórico por jogador para verificar justificações. P2: separar defesa pública e voto.                   | Falas públicas acessíveis; voto alterável antes de fechar e sem divulgar identidade da escolha antecipadamente.         | O pedido de defesa/voto na mesma resposta foi do ensaio. A app já tem controlo próprio para votar; não confundir com UI em falta.                                                                    |
| Hugo   | P1: consultar razões anteriores. P2: diferenciar alegações e revelações.                                     | Rever justificações e votos de rondas encerradas; não expor votos em curso.                                             | Justificações livres seriam novo registo; o jogo não as infere.                                                                                                                                      |
| Inês   | P1: histórico de falas/votos. P1: alegações vs factos.                                                       | Consultar declarações por dia e não apresentar investigação N3 inexistente.                                             | Mesma proposta de registo atribuído, sem reconstruções inventadas.                                                                                                                                   |

Todos os nove distinguiram explicitamente a experiência narrada da observação visual. Valorizaram conceptualmente persistência, repetição, sequência final e movimento reduzido; não avaliaram diretamente contraste, rasgões, sangue ou controlo sol/lua.

### Narrador/coordenador — décima perspetiva

- O anúncio continua legível nos dois temas, mantendo vermelho/preto e nomes persistentes. Nomes muito longos exigiam quebra no título em ecrãs estreitos; foi corrigida. Viewports de 320 e 390 px mostraram zero excesso horizontal após a correção da moldura de teste.
- Atualizar o estado sem nova ronda preservou as cartas; «Repetir anúncio» recriou-as. Os testes determinísticos cobrem paragem por movimento reduzido, ocultação e desmontagem, sem reinício ao voltar à página.
- A avaliação deve separar app e condução do ensaio: conservar texto literal dos resultados privados e não transmitir ação antes de verificar que está disponível. O relato de agentes não substitui verificação visual dos seus ecrãs.

## Prioridades para uma próxima iteração

1. **Registo opcional de declarações públicas, retratações e motivos de voto**, atribuídos ao autor e ao dia. Sete dos nove jogadores pediram histórico de debate. Requer desenho próprio: entrada manual, edição rastreável, visibilidade e relação com o voto sem expor escolhas em curso.
2. **Alegações claramente separadas de eventos confirmados**. Quatro agentes propuseram explicitamente esta distinção. Não transformar reivindicações de Vidente em resultados oficiais.
3. **Histórico privado estruturado de poderes**, aproveitando notas existentes e indicando ações concluídas, recursos gastos e ações indisponíveis apenas no momento permitido. Não criar uma segunda fonte divergente de resultados.
4. **Próximo ensaio com acesso direto dos jogadores à UI**, incluindo pessoas em dispositivos físicos. Isso permite avaliar as novidades visuais; este ensaio não o fez.

## Validação técnica desta continuação

- PNG experimentais transferidos de `public/assets/effects/` para `docs/previas/garras/assets/`; ausentes do ZIP de produção.
- Ciclo de animação extraído para `src/effect-playback.js`, com seis testes de movimento reduzido, ocultação, limpeza e duração/repetição.
- Cenário completo em `tests/final-sequence.test.js`: ações legais desde a distribuição até restarem Lobo/Caçador, votação no Caçador, disparo, zero vivos, sem vencedores, ordem das causas e repetição da configuração. Não força o resultado da partida dos agentes.
- Build e duas integrações contra o pacote Azure aprovados. Privacidade, reconexão e persistência também cobertas pelas integrações existentes, novamente executadas.
- Prévia `docs/previas/validacao.html`: três eliminações simultâneas, nome longo, temas claro/escuro, viewports 320/390 px. Desenho Canvas p95 observado entre 0,5 e 0,7 ms numa amostra local de 150 desenhos; não é medição de GPU, bateria ou desempenho num telemóvel físico.
- Página inicial e seletor de tema inspecionados nas larguras móveis. Validação anterior de formulário e preferência após recarregar continua registada.

## Evidência

- [Debate, justificações e intenções](terceira-partida/debate.md).
- [Ações enviadas e aceites pelo servidor](terceira-partida/acoes.jsonl).
- [Resultado final, eventos e 71 decisões oficiais](terceira-partida/resultado-final.json).
- [Estado após repetir a partida](terceira-partida/estado-narrador.json).
- [Prévia de validação](../previas/validacao.html).

Os JSON do narrador são documentação de uma partida já terminada e contêm os papéis finais; não incluem tokens de sessão. O servidor público Azure não foi alterado neste ensaio.
