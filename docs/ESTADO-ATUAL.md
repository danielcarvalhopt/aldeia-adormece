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

Ficheiros principais: `src/Elimination.jsx`, `src/claw-renderer.js`, `src/styles.css`, `src/GameMotion.jsx`, `src/phase-presentation.js`, `src/main.jsx` e `server/game.js`.

## Prévia e histórico

A [prévia atual](previas/garras/lobisomem.html) importa o componente real. O nome do ficheiro foi mantido para conservar o link; mostra apenas rasgões e sangue, com reprodução normal e câmara lenta. Requer o servidor de desenvolvimento, não é HTML autónomo.

Nesta sessão: [prévia local](http://localhost:3018/docs/previas/garras/lobisomem.html), enquanto o servidor estiver ativo. Para retomar, usar Node 24 e iniciar `npm run dev`, abrindo o mesmo caminho na porta indicada pelo servidor.

As prévias anteriores em `docs/previas/garras/` e os fragmentos em `fontes/` ficam como histórico. O utilizador escolheu inicialmente ataque cruzado, experimentou garras demoníacas e realistas, e acabou por aprovar a remoção da mão. Os PNG em `public/assets/effects/` são experiências preservadas; **nenhum é carregado pelo efeito atual**. Como estão em `public/`, continuam a ser copiados pelo build, apesar de não serem usados. [Prompts e origem das imagens](previas/garras/ASSET-LOBISOMEM.md).

O [relatório da segunda partida e feedback dos agentes](feedback/segunda-partida-agentes.md) conserva sugestões anteriores. Foi uma avaliação conceptual com agentes, não um estudo com utilizadores humanos em telemóvel.

## Validação

- Build de produção aprovado após retirar a garra.
- 98 testes aprovados após adicionar modo claro, incluindo cinco casos de inicialização do tema (preferência válida, inválida e armazenamento indisponível).
- Prévia final aprovada pelo utilizador. As experiências anteriores foram inspecionadas em Chrome desktop.
- Os 2 testes do pacote Azure e o CI tinham passado na implementação anterior; **não foram repetidos para esta versão final**.
- Ainda falta validar a animação final em telemóvel, múltiplas eliminações e uma partida completa. Testes das regras não substituem esta validação visual.

## Próximas tarefas

- [ ] Validar a versão final em desktop e telemóvel: velocidade normal, câmara lenta, múltiplas eliminações, nomes longos e desempenho.
- [ ] Confirmar movimento reduzido, ocultação da página, repetição e ausência de reinícios indevidos após atualizações/reconexão.
- [ ] Jogar uma partida local para verificar amanhecer, votação, morte encadeada pelo Caçador, final sem vencedores e nova partida com a mesma configuração; conferir privacidade das cartas.
- [ ] Antes de distribuir, retirar os PNG experimentais de `public/` para um arquivo de documentação, se se pretender conservá-los sem aumentar o pacote de produção.
- [ ] Gerar e validar novamente o pacote Azure com a versão final.
- [x] Enviar os checkpoints e atualizar o PR com a solução aprovada e o modo claro.
- [ ] Rever e publicar no Azure numa etapa posterior; não há publicação neste checkpoint.

## Modo claro

Implementado a pedido do utilizador: seletor sol/lua no cabeçalho, fundos marfim e texto escuro, preferência persistida em `localStorage` e aplicada antes da renderização. O tema inicial continua escuro. Funciona mesmo quando o armazenamento está indisponível. Formulários, painéis, navegação e avisos adaptam-se ao tema; ilustrações e eliminações mantêm as cores. Página inicial, formulário e persistência após recarregar verificados no Chrome desktop. Falta validação em telemóvel e de todos os estados de uma partida.

## Comandos de validação

Usar Node 24, conforme `.node-version` e `package.json`:

```sh
npm test
npm run build
npm run package:azure
bash scripts/test-azure-package.sh
```

Consultar [DEPLOYMENT.md](DEPLOYMENT.md) antes de publicar. As prévias em `docs/` não entram no bundle Vite.
