# Estado atual e próximas tarefas

Atualizado em **8 de dezembro de 2026** (Europe/Lisbon).

## Ponto de retoma — versão aprovada

O utilizador aprovou a animação **sem a mão/garra de lobisomem**. Manter os dois golpes cruzados em cerca de 0,4 segundos, rasgões em X, salpicos, sangue a escorrer na carta e tons vermelho/preto. Não voltar a introduzir a mão sem novo pedido.

O efeito está integrado em `ClawEffect`, usado no anúncio público de eliminações e na carta pessoal. `src/claw-renderer.js` desenha os rasgões e sangue em Canvas, sem carregar imagens. Preserva as trajetórias e os tempos aprovados. A animação termina aos 2,5 segundos, mantendo o resultado estático.

O componente conserva repetição, cancelamento ao desmontar, finalização ao ocultar a página e alternativa estática para movimento reduzido. O anúncio público usa apenas mortes já reveladas, sem expor personagens ou causas privadas.

## Repositório e publicação

- Repositório: [aldeia-adormece](https://github.com/danielcarvalhopt/aldeia-adormece).
- Branch: `codex/elimination-and-round-feedback`.
- Base implementada no commit `6cc9ff9`; documentação e primeiras prévias preservadas em `6de5694`.
- Este checkpoint guarda a versão aprovada sem garra, a prévia do componente, as experiências de imagem e este documento. Consultar `git log -1` para o identificador do commit que o contém.
- [PR #1](https://github.com/danielcarvalhopt/aldeia-adormece/pull/1): mantido em rascunho e atualizado com a versão aprovada e o modo claro.
- **Checkpoints enviados para a branch remota e PR atualizado; sem merge ou publicação no Azure.** O site público mantém a versão anterior.

## Já implementado

1. Anúncio de eliminações com rasgões e sangue, repetição e movimento reduzido; marcação da carta pessoal após a morte.
2. Mensagens distintas para amanhecer, votação, desempate, veredicto, noite e final; correção do aviso de amanhecer após votação e do temporizador do aviso.
3. Final «Sem vencedores» e resumo cronológico das eliminações da última ronda, incluindo consequências como o disparo do Caçador. Causas e autores apenas no resumo final.
4. «Jogar outra vez» conserva modo, personagens escolhidas e participantes, limpando identidades e dados da partida anterior. O narrador pode ajustar opções antes de redistribuir.

Ficheiros principais: `src/Elimination.jsx`, `src/claw-renderer.js`, `src/effect-playback.js`, `src/styles.css`, `src/GameMotion.jsx`, `src/phase-presentation.js`, `src/main.jsx` e `server/game.js`.

## Prévia e histórico

A [prévia atual](previas/garras/lobisomem.html) importa o componente real. O nome do ficheiro foi mantido para conservar o link; mostra apenas rasgões e sangue, com reprodução normal e câmara lenta. Requer o servidor de desenvolvimento, não é HTML autónomo.

Nesta sessão: [prévia local](http://localhost:3018/docs/previas/garras/lobisomem.html), enquanto o servidor estiver ativo. Para retomar, usar Node 24 e iniciar `npm run dev`, abrindo o mesmo caminho na porta indicada pelo servidor.

As prévias anteriores em `docs/previas/garras/` e os fragmentos em `fontes/` ficam como histórico. O utilizador escolheu inicialmente ataque cruzado, experimentou garras demoníacas e realistas, e acabou por aprovar a remoção da mão. Os PNG foram transferidos para `docs/previas/garras/assets/`; **não são carregados pelo efeito atual nem incluídos no ZIP de produção**. [Prompts e origem das imagens](previas/garras/ASSET-LOBISOMEM.md).

O [relatório da segunda partida e feedback dos agentes](feedback/segunda-partida-agentes.md) conserva sugestões anteriores. Foi uma avaliação conceptual com agentes, não um estudo com utilizadores humanos em telemóvel.

## Validação e tarefas concluídas

- [x] Corrigir nomes longos no título de eliminação e limitar o efeito ao anúncio, sem alargar o ecrã.
- [x] Inspecionar três eliminações simultâneas e temas claro/escuro em viewports de 320 e 390 px: zero excesso horizontal. Página inicial e seletor também verificados em larguras móveis. São viewports no Chrome desktop, não dispositivos físicos.
- [x] Confirmar atualização sem nova ronda e repetição na prévia. Seis testes determinísticos cobrem movimento reduzido, ocultação, desmontagem e duração/repetição.
- [x] Retirar imagens experimentais de produção, preservando-as na documentação.
- [x] Jogar nova partida real local com nove agentes jogadores e o agente principal como narrador: sala 253793, Aldeia vencedora D3, quatro sobreviventes, 71 decisões oficiais. Recolher feedback de cada jogador.
- [x] Verificar reset na sala real: Normal, mesmas três especiais, nove nomes e papéis antigos limpos.
- [x] Acrescentar cenário completo separado de Caçador/último Lobo até zero vivos, final sem vencedores e repetição da configuração. A partida dos agentes teve outro desfecho, sem disparo.
- [x] **105 testes aprovados**, build aprovado e **2 integrações do ZIP Azure aprovadas**, incluindo reconexão, persistência e privacidade.

[Relatório da terceira partida, decisões e feedback individual](feedback/terceira-partida-agentes.md). [Prévia de validação responsiva](previas/validacao.html), disponível no servidor de desenvolvimento. O desenho Canvas teve p95 entre 0,5 e 0,7 ms numa amostra local de 150 desenhos; não extrapolar para bateria/GPU de telemóvel.

## Revisão das regras originais

[Auditoria ao livro de regras](AUDITORIA-REGRAS.md), realizada em 8 de dezembro: sete diferenças corrigidas, 24 novos testes, **129 testes aprovados**, build e **duas integrações do ZIP aprovadas**. Inclui fim da alcateia com Judas, encerramento da caçada indecisa, ordem do Javali, Modelo removido pela maldição, resultado do Inquisidor, informação da Bruxa após gastar cura e revelação da Herdeira.

Esta revisão integra o novo checkpoint de regras na mesma branch e no PR #1. Consultar o último commit e respetivo CI para distinguir a validação desta revisão dos checkpoints anteriores. Sem publicação no Azure. `AGENTS.md` regista a obrigação de preservar o livro nas próximas alterações.

**Interpretações aprovadas e implementadas:** Inquisidor conta Lobos vivos (quatro ou mais: três alvos/dois acertos); Menina conserva origem do ataque para cura/conversão; Caçador e Herdeira têm disparos independentes; Bêbado vence sozinho, e zero sobreviventes não tem vencedores salvo vitória especial já determinada. Os quatro grupos pendentes estão fechados. As próximas melhorias podem ser avaliadas respeitando estas decisões e o livro; não foram implementadas nesta revisão.

## Próximas tarefas após o novo feedback

1. Desenhar um registo opcional de declarações públicas, retratações e justificações: sete dos nove jogadores pediram histórico de debate. Atribuir autor e ronda; não inferir falas ou intenções a partir dos votos.
2. Distinguir alegações de factos confirmados. Preservar blefes e nunca validar publicamente resultados privados durante a partida.
3. Avaliar histórico privado de poderes com noite/alvo/estado, aproveitando notas existentes. O resultado literal do Vidente já existe; uma discrepância neste ensaio foi de transmissão do coordenador.
4. Próximo ensaio com acesso direto dos jogadores à UI e dispositivos físicos. Os agentes desta partida receberam estados narrados e não avaliaram diretamente contraste ou animações.
5. Revisão/merge e publicação no Azure continuam numa etapa posterior, conforme o plano anterior. O pacote está preparado e validado; este ensaio e o feedback referem-se à versão local, não a uma publicação.

Não duplicar funcionalidades já existentes: atualizar voto aberto e resolver disparo antes do vencedor já estão implementados. O relatório separa pedidos novos de limitações do ensaio.

## Modo claro

Implementado a pedido do utilizador: seletor sol/lua no cabeçalho, fundos marfim e texto escuro, preferência persistida em `localStorage` e aplicada antes da renderização. O tema inicial continua escuro. Funciona mesmo quando o armazenamento está indisponível. Formulários, painéis, navegação e avisos adaptam-se ao tema; ilustrações e eliminações mantêm as cores. Página inicial, formulário e persistência após recarregar verificados no Chrome desktop. Viewports móveis verificados nesta continuação; o ensaio num dispositivo físico e a revisão visual de todos os estados mantêm-se como validação adicional.

## Comandos de validação

Usar Node 24, conforme `.node-version` e `package.json`:

```sh
npm test
npm run build
npm run package:azure
bash scripts/test-azure-package.sh
```

Consultar [DEPLOYMENT.md](DEPLOYMENT.md) antes de publicar. As prévias em `docs/` não entram no bundle Vite.
