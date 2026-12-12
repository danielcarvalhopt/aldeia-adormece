# A Aldeia Adormece · Ensaio mobile de 12 de dezembro de 2026

**A aldeia venceu ao nono dia.** Pedro, a Bruxa, foi o único sobrevivente. A partida terminou sem intervenção direta no estado do jogo. O histórico descarregado no ecrã do narrador está completo, com 258 registos desde a criação da sala até à vitória.

## Onde testámos

- **Safari publicado** — iPhone 17e simulado, iOS 27.2, em retrato. Duas execuções completas de XCTest contra [a app no Azure](https://aldeia-adormece-dc.azurewebsites.net), com 12 capturas cada. Não foi utilizado um iPhone físico.
- **Partida no Azure** — 20 agentes, um por jogador, mais o narrador automatizado. 21 sessões isoladas de Chromium com toque, nas dimensões 320 × 568, 375 × 667, 390 × 844 e 412 × 915. P06 usou movimento reduzido. A sala de ensaio foi a 889301. A primeira tentativa de configuração foi abandonada porque a automação verificou a seleção do Cupido antes da atualização do servidor.
- **Versão corrigida localmente** — compilação de produção, 91 testes Node aprovados, cenário de interface com oito jogadores e repetição dos formulários no Safari (33,934 s). O teste de oito jogadores prepara a mesa por WebSocket e valida os controlos em Chromium. A última alteração ao texto junto de «Encerrar votação» foi validada em Chromium. A partida de 20 não foi repetida nesta versão. O relatório descreve o estado anterior à publicação da interface `c29b713`.

## Safari e teclado

O simulador apresentava a barra de sugestões com o teclado fora do ecrã. O limite superior reportado era 888 pontos num ecrã de 844. Com um campo focado, a opção **Device → Keyboard → Toggle Software Keyboard** no Device Hub fez aparecer as teclas. A primeira execução passou em 41,026 s. A segunda passou em 36,359 s com a nova verificação de altura visível. O teste aguarda até seis segundos e guarda uma imagem mesmo se o teclado não aparecer.

- **Narrador** — criação da aldeia, deslocação até ao botão, escrita e gravação de notas privadas, mudança de separador e confirmação da persistência.
- **Jogador** — entrada com código numérico e nome, pesquisa por Vidente, abertura e fecho da ficha, regresso à carta. Os campos ficaram acessíveis e a navegação regressou ao fechar o teclado.
- Nos formulários mais altos foi necessário deslocar o conteúdo para chegar ao botão. Não observámos bloqueios depois de ativar o teclado. O ensaio não mede a fiabilidade em todos os teclados ou tamanhos de iPhone.

## Como jogaram os agentes

Cada agente recebeu o texto e uma imagem do seu próprio ecrã, definiu uma ordem de alvos, instruções condicionais sobre poderes e voto e uma observação de UX. A automação aplicou esses planos aos alvos disponíveis com toques nos botões da app, sem enviar comandos diretamente ao servidor. O narrador avançou pelo guião. Houve uma pausa de sincronização na confirmação dos Apaixonados. O ensaio retomou a mesma sala sem duplicar escolhas.

As propostas de debate foram calculadas a partir dos planos, fora da app. Todos escolheram seguir o suspeito mais proposto. Em igualdade de propostas prevaleceu o número menor. Isto produziu nove votações unânimes, inclusive votos no próprio jogador. No último dia, Ana e Pedro propuseram um ao outro e ambos votaram em Ana. O resultado é útil para testar a interface, mas não permite avaliar equilíbrio, persuasão ou estratégia humana. Não houve deliberação nova de cada agente a cada toque.

## Decisões por ronda

| Ronda | Noite e poderes | Voto da aldeia | Vivos no fim |
| --- | --- | --- | --- |
| 1 | Xavier uniu Olga e Fábio. Os quatro lobos escolheram Olga. Pedro salvou-a. Elsa investigou Olga. | 20 em Olga. Fábio morreu de desgosto. | 18 |
| 2 | Dois lobos escolheram Sofia e um escolheu Tomás. Isa mudou para Sofia. Elsa identificou Isa como Lobo. | 17 em Isa | 16 |
| 3 | A alcateia dividiu-se entre Elsa e Diogo e escolheu Diogo. | 15 em Cátia | 14 |
| 4 | Os lobos escolheram Elsa, a Vidente. | 13 em Luz | 12 |
| 5 | Os lobos escolheram Gabi. | 11 em Vera | 10 |
| 6 | Os lobos escolheram Hélder. | 9 em Mário | 8 |
| 7 | Os lobos escolheram Tomás. | 7 em Bento | 6 |
| 8 | Ana, o último Lobo, escolheu Xavier. | 5 em Noa | 4 |
| 9 | Ana escolheu Rita. Como Caçador, Rita reviu e confirmou José antes da votação. | 2 em Ana | 1 |

A alcateia fez 25 seleções e 19 confirmações. Houve seis mudanças de alvo em seis noites divididas. O botão de confirmação permaneceu desativado enquanto havia divergência. O narrador e os lobos viram quem votou em quem. A Bruxa guardou o veneno até ao fim. O histórico inclui 17 respostas a poderes, 39 avanços do guião e 99 votos diurnos.

## Problemas encontrados e correções locais

| Prioridade | Observação | Alteração e verificação |
| --- | --- | --- |
| Alta | Em 320 × 568, o nome impresso na carta podia ficar abaixo da navegação. | A largura adapta-se à altura e a revelação traz a carta para a área visível. O teste compara a base da carta com o topo da barra. A descrição longa continua acessível por deslocação. |
| Alta | A carta revelada dizia que o segredo estava seguro. Ao esconder, a face ficava visível durante parte da rotação. | O estado distingue «Carta visível» de «Carta oculta». A face desaparece imediatamente ao esconder. A carta também fecha ao mudar de ação privada ou de ronda da alcateia. O teste confirma a ocultação manual. |
| Alta | Depois de escolher outra pessoa, «Voto registado» continuava no ecrã e o botão aceitava reenviar o mesmo voto. | A mensagem identifica a escolha pendente e o voto em vigor. A atualização só fica disponível com uma alteração. O teste mudou o voto de Pessoa 1 para Pessoa 0 e confirmou um único votante na contagem. |
| Média | No narrador era preciso percorrer até 20 linhas para saber quantas pessoas tinham votado. | O total aparece antes dos resultados e junto do botão há uma indicação de votos em falta ou de votação completa. A contagem exclui jogadores presos e eliminados. |
| Média | A indicação de como esconder a carta era pequena e pouco contrastada. | A instrução passou de 10 para 13 px, com texto mais claro. A captura em 320 × 568 mostra a instrução inteira. |

## Próximas melhorias de UX e animação

1. **Estabilizar a mudança de fase.** Vários agentes interpretaram o aviso de noite como uma sobreposição. Nos ecrãs curtos, a faixa temporária reduz a área disponível e a sua saída desloca a interface. Experimentar substituir apenas o texto de uma zona de altura estável com uma transição de opacidade de 150 ms. Medir a posição dos botões antes e depois do aviso.
2. **Reduzir o percurso do voto.** Com 20 nomes, a escolha e o botão podem ficar longe um do outro. Testar um resumo compacto com o nome selecionado junto da confirmação, dentro da área de jogo. Verificar que o último nome continua acessível e que o resumo não cobre a navegação ou o teclado.
3. **Cupido.** Na revisão privada, desenhar em 220 ms uma ligação entre os dois nomes. Manter a confirmação explícita, retirar a ligação ao voltar atrás e não mostrar o efeito a terceiros.
4. **Alcateia.** Conservar os indicadores de consenso existentes. Ao mudar um voto, destacar só a linha alterada durante 150 ms e mostrar quantas confirmações faltam. Testar a perda de consenso depois de uma confirmação parcial.
5. **Caçador e privacidade.** Marcar a passagem da revisão para a confirmação com um selo discreto de 180 ms no recibo. Ao esconder qualquer carta, animar apenas o verso, nunca prolongar a exposição da identidade.

Estas propostas foram implementadas após este primeiro ensaio. Ver [segunda sessão e validação](UI-MOTION-QA.md). Com movimento reduzido, os estados finais devem aparecer imediatamente, com texto e ícone. Os efeitos privados não devem produzir pistas sonoras ou visuais nos outros dispositivos.

## Evidência e repetição

Na pasta local `output/qa20/` encontram-se as capturas, o histórico da app em `history.json`, as observações individuais em `plans.json` e as provas da versão corrigida em `local/`. O histórico contém papéis secretos desta partida fictícia. O ficheiro `clicks.jsonl` é um registo parcial de botões, não a contagem oficial. Para o procedimento nativo consultar [Mobile QA](MOBILE-QA.md).

Para repetir o teste de regressão da interface com Node 24, usar um servidor descartável com a compilação corrente e Chromium disponível.

```sh
npm run build
npm test
PORT=3058 DATA_DIR=tmp/mobile-regression npm start
# Noutro terminal
BASE_URL=http://127.0.0.1:3058 QA_OUTPUT=output/mobile-regression node tests/ui/badge-flow.mjs
```

Definir `CHROME_PATH` quando o executável de Chromium não estiver no caminho esperado pelo Playwright.
