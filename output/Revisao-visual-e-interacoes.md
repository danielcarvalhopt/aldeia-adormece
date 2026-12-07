# Revisão do vídeo e das interações — 7 de dezembro de 2026

Foram inspecionados fotogramas ao longo da apresentação de 3m35s, as capturas originais das sequências e os fluxos correspondentes na aplicação. As correções abaixo estão na aplicação; o MP4 existente é a gravação anterior a esta revisão.

| Problema | Correção | Verificação |
| --- | --- | --- |
| Guião parcialmente fora do ecrã nas sequências Cupido/Caçador; deslocamentos herdados entre ecrãs | Uma única gestão da posição de leitura. Novo chamamento abre no início; atualizações de votos não deslocam o leitor. Formulários manuais fechados deixam de provocar scroll | Avanço do Caçador e navegação para a mesa no navegador |
| Revisão da escolha podia aparecer abaixo da zona visível no telemóvel | Revisão e botão definitivo entram juntos na área visível | Cupido e Caçador, 390×844 |
| Recibo “Escolha confirmada” sem identificação do alvo | Mostra a escolha autenticada guardada pelo servidor, incluindo após recarregar | João e Ana no Cupido; Bruno no Caçador |
| Caçador eliminado aparecia com poder “Eliminado” antes de disparar | Estados “Disparo pendente”, “Disparo confirmado” e “Usado” | Fluxo completo no navegador e teste de regressão |
| Botão da alcateia prometia bloquear apenas o voto individual | “Confirmar o alvo da alcateia”; bloqueio continua a depender de todas as confirmações | Divergência → consenso → 1/2 → mudança de alvo e anulação → 2/2 bloqueado |
| Guião mandava adormecer mas o título/etapa seguinte anunciava acordar após a votação | Título, ícone e etapa seguinte coerentes; guião enumera as mortes do dia antes de adormecer | Compilação e teste da etapa seguinte após morte do Caçador |
| Jogador no catálogo não tinha aviso de que era a sua vez | Aviso discreto com regresso à ação, sem nome da personagem nem alvos | Catálogo → aviso → seleção do Cupido |
| Recarregar separadores podia trocar narrador e jogador | Sessão por separador, com recuperação no dispositivo e respeito pelo código do convite | Dois separadores recarregados e dois testes de regressão |

## Validação

- 73 testes Node passaram, incluindo poderes, privacidade, consenso, reconexão, sessões e integração WebSocket.
- Compilação Vite concluída.
- Inspeção visual em 390×844 e 320×568; navegação inferior permanece no fundo, separada do conteúdo que desliza.
- Caçador: 7 vivos/1 eliminado antes do disparo; 6 vivos/2 eliminados depois; Bruno com causa “Disparo do Caçador · João”; poder de João usado com alvo Bruno.
- A verificação de layout foi feita no navegador com dimensões móveis, sem ensaio num dispositivo físico.
