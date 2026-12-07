# Insígnia e histórico — validação de 7 de dezembro de 2026

## Alterações

- O evento de sucessão identifica o portador anterior como autor da escolha, mesmo estando eliminado.
- O narrador dispõe de um histórico persistente de decisões aceites: entradas, configuração, votos e alterações, confirmações da alcateia, escolhas de poderes (incluindo não usar) e transições. No final pode descarregar JSON com decisões, efeitos, personagens e resultado. O ficheiro contém informação secreta da partida, mas não tokens de sessão. A conversa presencial não é registada.
- A Insígnia é eleita nos dispositivos dos jogadores vivos e não presos. O narrador só fecha depois de todos votarem; empates abrem novo escrutínio entre os candidatos empatados. Num empate de eliminação, o portador recebe uma escolha privada, revê e confirma; o narrador aplica a decisão. Os votos ficam fechados enquanto se espera.
- Começar outra partida limpa também Insígnia, vencedor e restantes campos da anterior. O histórico anterior deve ser exportado antes de reiniciar.

Salas criadas antes desta atualização continuam recuperáveis, mas apresentam histórico parcial: decisões passadas que nunca foram registadas não podem ser reconstruídas.

## Testes automáticos

88 testes Node aprovados localmente e no [CI 47834725208](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/47834725208), commit `f3f95c16340ccf4924d52f595f5b20cde965e1f5`.

As duas integrações são repetidas contra o ZIP autónomo do Azure. A nova integração usa narrador e dez clientes WebSocket, reinicia o servidor durante uma eleição, depois de uma escolha de desempate e no final. Verifica autorização, chaves antigas, alvos inválidos, bloqueio de votos, sucessão pelo eliminado, conservação do histórico e privacidade.

O teste adicional de prisão confirma que o preso não pode votar na eleição e não bloqueia o fecho pelos restantes participantes.

## Interface

No navegador integrado, com viewport de 390 × 844, foi percorrido um cenário separado de oito jogadores:

1. Abertura da eleição pelo narrador e voto pela interface do jogador.
2. Contagem de oito votos e conclusão pelo narrador.
3. Empate controlado 4–4–1, seleção entre os empatados no ecrã do portador, revisão e confirmação definitiva.
4. Narrador recebe a escolha e conclui a eliminação.
5. No final, download real de `aldeia-881642-historico.json`: 76 decisões, nove eventos, histórico completo, sem tokens. Sem erros de JavaScript registados no ecrã do narrador.

Os restantes votos e a conclusão desta sala de interface foram conduzidos pelo protocolo autenticado. Não se trata de uma nova execução de Safari/XCTest; a revisão anterior de teclado iOS está em [MOBILE-QA.md](MOBILE-QA.md). O script opcional `tests/ui/badge-flow.mjs` descreve o percurso para Playwright; nesta sessão o lançamento direto do Chrome falhou, pelo que a verificação de interface foi realizada no navegador integrado.

O pacote final do CI foi ainda servido isoladamente em `localhost:3019`, com uma sala de teste preparada com um jogador preso. A interface apresentou sete eleitores elegíveis, o aviso de prisão e nenhum controlo de voto para esse jogador. Um jogador elegível votou pela interface e a contagem passou de 0/7 para 1/7.

## Partida autónoma de dez agentes

Sala local **207255**, 7 de dezembro, 13:31–14:00 UTC. Um narrador e dez agentes independentes, cada um limitado à sua projeção privada e à discussão pública. Escolhas efetuadas através de sessões WebSocket distintas; não foi uma automatização de onze ecrãs de browser. A discussão foi sequencial e os votos foram pedidos depois de todos falarem. Foram dados turnos adicionais para ler revelações tardias.

A partida começou na candidata `ed3cde0`; a correção posterior de prisão (`f3f95c1`) foi validada separadamente por teste automatizado, interface e partida completa sobre o ZIP final. A partida dos agentes não incluía Polícia.

Resultado: **sem vencedor**, ao fim de quatro noites. Carla, Caçadora, foi eliminada pela aldeia e disparou em Duarte, o último Lobo. Hugo morreu pela ligação amorosa. Não sobraram jogadores vivos. O portador reconheceu a sucessão sem alvos disponíveis antes do fecho da partida.

- 115 comandos, 80 intervenções de discussão e 121 decisões persistidas; 20 eventos de efeitos.
- Zero erros do servidor. As onze sessões receberam o mesmo resultado final e dez pontuações.
- 1 095 projeções de jogador verificadas: sem histórico privado do narrador, identidades vivas ocultas e alcateia visível apenas aos Lobos vivos.
- Dez estados de alcateia bloqueada verificados: mesmo alvo e confirmação de todos.
- 20 avanços com pré-condições satisfeitas, quatro votações diurnas completas, dois escrutínios da Insígnia e dez escolhas pessoais de poder.
- A eleição empatou naturalmente e o segundo escrutínio elegeu Duarte. Não ocorreu empate numa eliminação: esse percurso foi exercitado nos testes controlados e na interface.
- A sucessão com um destinatário vivo e a autoria correta foram verificadas nas integrações; na partida autónoma não restava destinatário, pelo que não foi emitido evento de transferência.

Uma chamada do narrador ao agente Vidente na segunda noite foi indevida: o poder estava bloqueado pelo ataque pendente. O agente observou `myAction: null` e não enviou comando. Não foi uma rejeição do servidor nem um defeito da app.

[Histórico exportado](../output/agent-game-207255/historico.json), [atividade completa](../output/agent-game-207255/atividade.md), [verificação de privacidade](../output/agent-game-207255/verification.json) e [pré-condições de conclusão](../output/agent-game-207255/completion-audit.json).

## Verificação pública após deployment

Sala **310966** no Azure: um narrador e oito clientes WSS completaram eleição da Insígnia, empate controlado, escolha privada do portador e conclusão da partida. O histórico final foi exportado e validado; nenhum jogador recebeu `decisionHistory`. HTML/JS/CSS públicos coincidiram por SHA-256 com o artefacto do CI. [Versão, pacote e identificador Azure](DEPLOYMENT.md).
