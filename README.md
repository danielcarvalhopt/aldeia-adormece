# A Aldeia Adormece

Webapp em português, pensada para jogar presencialmente com um narrador e 8–25 jogadores. Cada pessoa entra na sala pelo seu telemóvel. A alcateia vota nos telemóveis com consenso e confirmação de todos. Todas as escolhas de poderes são feitas na app pela personagem respetiva; a discussão acontece à mesa.

**Jogo original:** coordenação e grafismo de André do Estaminé; banda sonora de João Neves. [Créditos completos dos ilustradores e jogos de origem](CREDITOS.md). Adaptação digital independente, não oficial.

**App publicada:** [aldeia-adormece-dc.azurewebsites.net](https://aldeia-adormece-dc.azurewebsites.net). Branch principal: `master`.

- [Deployment Azure: estado atual, arquitetura, publicação e recuperação](docs/DEPLOYMENT.md)
- [Revisão mobile e testes Safari iOS com teclado](docs/MOBILE-QA.md)
- [Insígnia, histórico e validação com agentes](docs/BADGE-HISTORY-QA.md)
- [Quinta série com memória revista e cinco controlos emparelhados](docs/agentes-memoria.html) · [Dados](docs/agentes-memoria.json)
- [Auditoria das 15 vitórias consecutivas da aldeia](docs/auditoria-agentes.html)
- [Memória de testes dos agentes](docs/AGENTES.md) e [comparação das quatro séries de 25 jogadores](docs/agentes-quatro-series.html)
- [Nova série de 15 partidas após a revisão das poções e do desempate](docs/UI-WITCH-QA.md)
- [15 partidas com 8, 18 e 25 agentes e validação da Bruxa](docs/UI-15-GAMES-QA.md)
- [Partida mobile completa com 25 agentes](docs/UI-25-AGENTS-QA.md)

## Executar localmente

Requer Node.js 24.x e npm. A versão usada no CI está em [.node-version](.node-version) (24.21.0); o intervalo suportado está em [package.json](package.json). Com nvm, executar `nvm install` e `nvm use` na raiz do repositório.

```sh
npm ci --include=dev
npm --ignore-scripts=false run dev
```

Abrir http://localhost:3017. Para jogar através do servidor local, os jogadores devem estar na mesma rede Wi-Fi e abrir o endereço de rede apresentado no convite. Quando o narrador abre a app em localhost, o convite usa automaticamente um IP privado do computador. Uma firewall local pode impedir ligações à porta 3017.

Para servir o build de produção localmente:

```sh
npm --ignore-scripts=false run build
npm --ignore-scripts=false start
```

A opção `--ignore-scripts=false` permite executar os scripts mesmo quando o npm tem `ignore-scripts=true` configurado globalmente.

## Testes

```sh
npm --ignore-scripts=false run build
npm --ignore-scripts=false test
npm --ignore-scripts=false run package:azure
bash scripts/test-azure-package.sh
```

A última validação local passou nos **163 testes Node**. As cinco integrações usam dados temporários e as portas 3097, 3099, 3224 e 3233. Cobrem partidas, eleições, reinícios, a verificação privada da ligação e a recuperação de pedidos interrompidos. O último comando repete as cinco integrações no ZIP autónomo destinado ao Azure.

O [CI](.github/workflows/ci.yml) corre em Linux nos pushes para `master` e nas pull requests. Compila, testa e produz o artefacto `azure-app` (`aldeia.zip`), retido durante 7 dias; **não publica automaticamente**.

A revisão mobile cobriu Chromium e WebKit, além do Safari no simulador iOS 27.2. No iPhone 17e verificámos os formulários com teclado aberto, as notas e a consulta de cartas. No iPhone 18 Pro verificámos o guião do narrador, o consenso da alcateia e a mudança do voto pelo jogador. Requer macOS, Xcode, runtime iOS e a gem `xcodeproj`; não corre no CI Linux. [Preparação, comando XCTest/simctl e limites da validação](docs/MOBILE-QA.md#repetir-os-testes-de-safari).

## Experiência

**Se a ligação cair**, mantém o mesmo separador aberto. Ao mudar de rede ou regressar ao Safari, a app recupera o estado da mesa. Se a ligação parecer aberta mas deixar de receber atualizações, a app verifica se o servidor responde. O jogador volta ao seu lugar e pode identificá-lo pela marca «Tu».

Durante até 60 segundos, a app tenta confirmar uma entrada ou uma jogada pendente. Um voto, poder ou avanço do guião já aceite não volta a ser aplicado. Se a votação ou o consenso tiver mudado, verifica o aviso antes de confirmar uma nova escolha. Se o prazo terminar, confirma o estado da mesa quando a ligação regressar. Ao criar uma sala como narrador, mantém o formulário aberto até receberes o código.

- A fase ocupa uma linha fixa no cabeçalho. A votação distingue a seleção pendente do voto confirmado e mantém o resumo junto do botão.
- O [Cupido e os Apaixonados](output/video/Cupido-e-Apaixonados.mp4) têm quatro perspetivas sincronizadas no vídeo. O Cupido pode consultar as cartas sem perder a escolha. O coração fecha quando o servidor aceita o par. Cada Apaixonado revela o nome em privado e confirma. Só o narrador vê o progresso das duas respostas. [Ensaios com 8 e 25 jogadores](docs/UI-MOTION-QA.md#cupido-e-apaixonados).
- A [Bruxa](output/video/A-Bruxa.mp4) vê os dois frascos e revê a escolha antes de confirmar. Usar uma poção esvazia o frasco. Guardá-la coloca a rolha e conserva o líquido. A carta pessoal mostra o que resta. O narrador vê o resultado separado da fala a ler. [Testes das poções](docs/UI-MOTION-QA.md#bruxa).
- A [Vidente](output/video/A-Vidente.mp4) escolhe a pessoa a investigar e confirma o nome. Quando o narrador termina a chamada, o olho continua fechado até a Vidente tocar em «Revelar a visão». O guião só assinala a entrega. O resultado fica disponível em privado para consulta posterior. [Vídeo e testes com 8 e 25 jogadores](docs/UI-MOTION-QA.md#vidente).
- A [galeria das restantes 18 cartas e da Insígnia](output/video/cartas/index.html) mostra o ecrã do narrador ao lado de cada jogador. Inclui trocas com a carta tapada, o olho da Raposa, a letra do Médium, a última decisão do Caçador e a passagem da Insígnia. As mensagens privadas ficam disponíveis para consulta. [Vídeos individuais e instruções para repetir os 19 cenários](docs/UI-MOTION-QA.md#restantes-cartas-e-insígnia).
- Na [votação da alcateia](output/video/A-Alcateia.mp4), o narrador e os Lobos vivos veem o acordo, as confirmações anuladas e o bloqueio final. O guião assinala a frase de fecho com «Lê agora». [Teste local com 25 jogadores](docs/UI-MOTION-QA.md#votação-da-alcateia).

- Entrada por código ou convite; nomes únicos; 8–25 jogadores, sem contar o narrador.
- Modos iniciante, normal e avançado, com escolha de personagens e validações de composição.
- Carta com rotação 3D, reflexo e inclinação, transições de fase, confirmações animadas e respeito por movimento reduzido.
- Carta pessoal escondida por defeito, explicação num toque, informações privadas e ocultação ao colocar a página em segundo plano.
- Catálogo público de todas as cartas do baralho inicial, com imagens, poderes e quantidades. O Ladrão mantém as cartas de reserva secretas.
- Guião falado no ecrã do narrador, com chamamento, instruções privadas, despedida e próximo passo pela ordem do livro; escolhas, poderes consumíveis, mortes encadeadas, conversões e condições especiais de vitória.
- Alcateia com votos visíveis em direto apenas aos Lobos vivos e ao narrador. Todos escolhem o mesmo alvo e confirmam; mudar de alvo anula as confirmações anteriores. O servidor só bloqueia a decisão após confirmação de todos.
- Mesa privada permanente do narrador: personagens, vivos/eliminados, causas e responsáveis pelas mortes, poderes disponíveis/usados e histórico por noite.
- Poderes privados com seleção, revisão e confirmação no dispositivo do jogador. Inclui os dois apaixonados do Cupido, disparo do Caçador mesmo depois de eliminado, sucessão da Insígnia, reservas do Ladrão, poções, investigação, conversões e herança. O narrador aguarda as respostas e conclui a etapa; não pode substituir escolhas de jogadores online.
- Visões da Vidente guardadas por noite. Resultados da Raposa e letra do Médium entregues em informações secretas. A pessoa eliminada pela aldeia no dia anterior envia a letra pela app.
- A Bruxa pode curar-se e usar ambas as poções na mesma noite. Interpretamos «outro jogador» como um alvo diferente da pessoa curada nessa noite (livro de regras, pp. 11 e 23). O lembrete é privado e o servidor valida a escolha.
- Em mobile, a mesa completa abre pelo atalho do narrador ou pelo separador «A mesa». A votação indica o progresso e quem falta votar. O desempate identifica os candidatos e exige uma escolha nova.
- Debate, temporizador, votação em duas colunas, eleição digital da Insígnia, imunidade e prisão. O narrador vê os dois mais votados, pode abrir a contagem completa e saltar para o botão de fecho sem encerrar a votação.
- Na votação da aldeia, o portador da Insígnia escolhe entre os empatados. Sem Insígnia, todos os eleitores, incluindo os empatados, voltam a votar apenas entre os mais votados. Se o empate persistir, ninguém é eliminado nessa votação (livro de regras, p. 28).
- Histórico privado de decisões aceites, incluindo mudanças de voto, confirmações da alcateia e poderes guardados. O narrador pode descarregar o JSON completo no fim, antes de começar outra partida. Salas anteriores à atualização são identificadas como histórico parcial; a conversa presencial não faz parte deste registo.
- Bloco privado do narrador, com rascunho preservado no dispositivo e gravação explícita na sala; histórico, observações da Vidente/Raposa, relações e poderes utilizados.
- Banda sonora original, ativada por gesto, com volume. Áudio comprimido para cerca de 28 MB e servido com HTTP Range em produção. Não é descarregado antes de o utilizador o pedir.
- Pontuação opcional por partida, incluindo revisão dos pontos de poder pelo narrador.
- Reconexão automática e persistência das salas após reiniciar o servidor.

## Regras e decisões do narrador

O narrador continua a ser o juiz do jogo, como no livro. A app não substitui a conversa nem observa gestos:

- A escolha dos Lobos é recebida dos dispositivos e exige consenso confirmado; o narrador não pode substituí-la. Regista apenas a observação presencial da Menina apanhada; os outros alvos e poderes são escolhidos pelos jogadores na app. A opção «Não atacar» também exige consenso.
- O narrador abre a eleição da Insígnia; cada jogador vivo e não preso vota no seu telemóvel. Só se pode concluir depois de todos votarem. Um empate abre novo escrutínio entre os candidatos empatados. Nas eliminações diurnas empatadas, os votos ficam fechados e o portador decide na app; o narrador aguarda a confirmação e aplica o resultado. As sucessões também são escolhidas pelo portador, mesmo depois de eliminado.
- O Médium recebe uma letra privada na app. Não pode ser enviada uma mensagem livre.
- A vitória por empate técnico é confirmada pelo narrador quando a alcateia tem pelo menos tantos jogadores como a aldeia, depois de verificar os poderes e a Insígnia. Não é aplicada automaticamente por simples paridade.
- A pontuação da denúncia da Menina (+3) depende do que aconteceu na conversa, pelo que é revista manualmente no final. A app não mantém um campeonato acumulado entre várias partidas.
- Para participantes explicitamente adicionados sem telemóvel, o narrador tem os mesmos formulários de escolha na app. Não pode usar esse recurso por jogadores que entraram nos seus dispositivos.
- A ordem da lista representa a ordem física à mesa. A primeira pessoa a seguir a cada jogador na lista circular é considerada à sua esquerda.

## Servidor e publicação

React + Vite no cliente; Node.js + WebSocket no servidor; fontes e recursos locais. Não requer uma base de dados externa; o alojamento usa os recursos da subscrição Azure existente.

Variáveis opcionais:

- `PORT`: porta HTTP/WebSocket (3017).
- `NODE_ENV=production`: servir o build de `dist`.
- `DATA_DIR`: pasta privada de persistência (`.data`).
- `PUBLIC_URL`: URL pública usada nos convites, por exemplo `https://aldeia.exemplo.pt`. No Azure, `WEBSITE_HOSTNAME` fornece automaticamente a origem quando não há substituição explícita.

Para publicar é necessário um serviço Node persistente com suporte a WebSocket, HTTPS e um volume persistente para `DATA_DIR`. Não é um site exclusivamente estático. O estado é mantido por um único processo; várias réplicas exigiriam uma camada de estado partilhado. App publicada: [A Aldeia Adormece](https://aldeia-adormece-dc.azurewebsites.net).

A autorização usa tokens aleatórios distintos para o narrador e cada jogador. O código de sala permite apenas entrar no lobby; não permite obter identidades existentes nem controlar o narrador. O servidor envia projeções filtradas do estado. Os tokens de recuperação são guardados no dispositivo; apagar o armazenamento do browser elimina essa recuperação. A pasta de dados nunca é servida publicamente, incluindo em desenvolvimento.

## Materiais e créditos

As cartas foram recortadas do cartaz fornecido (`AAA_cartaz_90x70.pdf`). As regras seguem `AAA_livro_regras.pdf`; o bloco e a música foram integrados a partir de `AAA_bloco_notas.pdf` e `AAA_banda_sonora.mp3`. Os originais do livro e do bloco estão disponíveis dentro da app.

Coordenação e grafismo: André do Estaminé. Banda sonora: João Neves. Os 23 ilustradores e os autores dos jogos de origem estão identificados em [CREDITOS.md](CREDITOS.md), na app e no fecho da apresentação. Esta implementação não altera a autoria dos materiais nem constitui uma edição oficial.

## Deployment no Azure

A app está publicada no Azure App Service Linux, partilhando o plano B1 existente `asp-socios-arcum`, no grupo `rg-socios-arcum`, em West Europe. Usa Node 24, HTTPS/WSS, **uma instância e um processo Node**, com dados privados persistentes em `/home/aldeia-data`.

A versão de **13 de dezembro de 2026** usa o [commit `dff8760`](https://github.com/danielcarvalhopt/aldeia-adormece/commit/dff876007d53ce633b495da709bed7f33d789c88) na interface e no servidor. **Recarrega uma vez os separadores que já estavam abertos** para ativar as melhorias de reconexão.

O [CI 49055667050](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/49055667050) passou os 163 testes e as cinco integrações do pacote. O [ensaio de Wi-Fi e 5G no iPhone físico](docs/MOBILE-QA.md#wi-fi-e-5g-no-iphone-físico-em-13-de-dezembro-de-2026) inclui os tempos de recuperação do narrador e do jogador. A [verificação de ligação](docs/MOBILE-QA.md#recuperação-de-ligação-em-13-de-dezembro-de-2026) descreve os cortes simulados. A [criação de salas](docs/MOBILE-QA.md#criação-de-salas-no-safari-em-13-de-dezembro-de-2026) e os [botões do guião no Safari](docs/MOBILE-QA.md#guião-no-safari-após-a-correção-de-13-de-dezembro-de-2026) têm ensaios próprios.

A [nova série de 15 partidas](docs/UI-WITCH-QA.md) valida as cinco melhorias. A [série anterior](docs/UI-15-GAMES-QA.md) detalha os resultados por dimensão e a correção da automação da Bruxa. O [ensaio de votação com 20 agentes](docs/UI-MOTION-QA.md) descreve as duas partidas, os cinco estilos de decisão e os testes de interface. O [procedimento Safari](docs/MOBILE-QA.md#teclado-de-software-no-device-hub) explica como ativar o teclado no simulador.

O [guia de deployment](docs/DEPLOYMENT.md) inclui o diagrama, configuração, preparação do pacote, comandos de publicação e recuperação:

- **Só interface compatível:** enviar os novos assets primeiro e `dist/index.html` no fim, com `--restart false`, mantendo os assets anteriores.
- **Servidor ou pacote completo:** reservar uma janela sem partidas, parar apenas esta app, publicar o ZIP validado e voltar a arrancar.

Não ativar múltiplas réplicas sobre o mesmo ficheiro de estado. Backups externos e limpeza automática de salas continuam por configurar. O plano partilha CPU/memória com outras apps; a capacidade sob carga prolongada ainda não foi medida.
