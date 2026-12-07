# A Aldeia Adormece

Webapp em português, pensada para jogar presencialmente com um narrador e 8–25 jogadores. Cada pessoa entra na sala pelo seu telemóvel. A alcateia vota nos telemóveis com consenso e confirmação de todos. Todas as escolhas de poderes são feitas na app pela personagem respetiva; a discussão acontece à mesa.

**Jogo original:** coordenação e grafismo de André do Estaminé; banda sonora de João Neves. [Créditos completos dos ilustradores e jogos de origem](CREDITOS.md). Adaptação digital independente, não oficial.

## Executar

Requer Node.js 20.19+ e npm.

```sh
npm install
npm run dev
```

Abrir http://localhost:3017. Os jogadores devem estar na mesma rede Wi-Fi e abrir o endereço de rede apresentado no convite. Quando o narrador abre a app em localhost, o convite usa automaticamente um IP privado do computador. Uma firewall local pode impedir ligações à porta 3017.

```sh
npm run build
npm start
npm test
```

`npm test` executa os testes de regras e um teste de integração com narrador e oito clientes WebSocket. O teste de integração requer o build (`npm run build`) e usa a porta 3097 e uma pasta de dados temporária.

Se o ambiente tiver `ignore-scripts=true` configurado globalmente no npm, executar `npm --ignore-scripts=false run dev` (ou `build`, `start`, `test`).

## Experiência

- Entrada por código ou convite; nomes únicos; 8–25 jogadores, sem contar o narrador.
- Modos iniciante, normal e avançado, com escolha de personagens e validações de composição.
- Carta com rotação 3D, reflexo e inclinação, transições de fase, confirmações animadas e respeito por movimento reduzido.
- Carta pessoal escondida por defeito, explicação num toque, informações privadas e ocultação ao colocar a página em segundo plano.
- Catálogo público de todas as cartas do baralho inicial, com imagens, poderes e quantidades. O Ladrão mantém as cartas de reserva secretas.
- Guião falado no ecrã do narrador, com chamamento, instruções privadas, despedida e próximo passo pela ordem do livro; escolhas, poderes consumíveis, mortes encadeadas, conversões e condições especiais de vitória.
- Alcateia com votos visíveis em direto apenas aos Lobos vivos e ao narrador. Todos escolhem o mesmo alvo e confirmam; mudar de alvo anula as confirmações anteriores. O servidor só bloqueia a decisão após confirmação de todos.
- Mesa privada permanente do narrador: personagens, vivos/eliminados, causas e responsáveis pelas mortes, poderes disponíveis/usados e histórico por noite.
- Poderes privados com seleção, revisão e confirmação no dispositivo do jogador. Inclui os dois apaixonados do Cupido, disparo do Caçador mesmo depois de eliminado, sucessão da Insígnia, reservas do Ladrão, poções, investigação, conversões e herança. O narrador aguarda as respostas e conclui a etapa; não pode substituir escolhas de jogadores online.
- Resultados da Vidente/Raposa e letra do Médium entregues em informações secretas. A pessoa eliminada pela aldeia no dia anterior envia a letra pela app.
- Debate, temporizador, votação, Insígnia, segunda votação em caso de empate, imunidade e prisão.
- Bloco privado do narrador, histórico, observações da Vidente/Raposa, relações e poderes utilizados.
- Banda sonora original, ativada por gesto, com volume. Áudio comprimido para cerca de 28 MB e servido com HTTP Range em produção. Não é descarregado antes de o utilizador o pedir.
- Pontuação opcional por partida, incluindo revisão dos pontos de poder pelo narrador.
- Reconexão automática e persistência das salas após reiniciar o servidor.

## Regras e decisões do narrador

O narrador continua a ser o juiz do jogo, como no livro. A app não substitui a conversa nem observa gestos:

- A escolha dos Lobos é recebida dos dispositivos e exige consenso confirmado; o narrador não pode substituí-la. Regista apenas a observação presencial da Menina apanhada; os outros alvos e poderes são escolhidos pelos jogadores na app. A opção «Não atacar» também exige consenso.
- A eleição da Insígnia é feita à mesa e registada no separador «A aldeia». As sucessões são guiadas pela app.
- O Médium recebe uma letra privada na app. Não pode ser enviada uma mensagem livre.
- A vitória por empate técnico é confirmada pelo narrador quando a alcateia tem pelo menos tantos jogadores como a aldeia, depois de verificar os poderes e a Insígnia. Não é aplicada automaticamente por simples paridade.
- A pontuação da denúncia da Menina (+3) depende do que aconteceu na conversa, pelo que é revista manualmente no final. A app não mantém um campeonato acumulado entre várias partidas.
- Para participantes explicitamente adicionados sem telemóvel, o narrador tem os mesmos formulários de escolha na app. Não pode usar esse recurso por jogadores que entraram nos seus dispositivos.
- A ordem da lista representa a ordem física à mesa. A primeira pessoa a seguir a cada jogador na lista circular é considerada à sua esquerda.

## Servidor e publicação

React + Vite no cliente; Node.js + WebSocket no servidor; fontes e recursos locais. Não depende de serviços pagos ou bases de dados externas.

Variáveis opcionais:

- `PORT`: porta HTTP/WebSocket (3017).
- `NODE_ENV=production`: servir o build de `dist`.
- `DATA_DIR`: pasta privada de persistência (`.data`).
- `PUBLIC_URL`: URL pública usada nos convites, por exemplo `https://aldeia.exemplo.pt`.

Para publicar é necessário um serviço Node persistente com suporte a WebSocket, HTTPS e um volume persistente para `DATA_DIR`. Não é um site exclusivamente estático. O estado é mantido por um único processo; várias réplicas exigiriam uma camada de estado partilhado. App publicada: [A Aldeia Adormece](https://aldeia-adormece-dc.azurewebsites.net).

A autorização usa tokens aleatórios distintos para o narrador e cada jogador. O código de sala permite apenas entrar no lobby; não permite obter identidades existentes nem controlar o narrador. O servidor envia projeções filtradas do estado. Os tokens de recuperação são guardados no dispositivo; apagar o armazenamento do browser elimina essa recuperação. A pasta de dados nunca é servida publicamente, incluindo em desenvolvimento.

## Materiais e créditos

As cartas foram recortadas do cartaz fornecido (`AAA_cartaz_90x70.pdf`). As regras seguem `AAA_livro_regras.pdf`; o bloco e a música foram integrados a partir de `AAA_bloco_notas.pdf` e `AAA_banda_sonora.mp3`. Os originais do livro e do bloco estão disponíveis dentro da app.

Coordenação e grafismo: André do Estaminé. Banda sonora: João Neves. Os 23 ilustradores e os autores dos jogos de origem estão identificados em [CREDITOS.md](CREDITOS.md), na app e no fecho da apresentação. Esta implementação não altera a autoria dos materiais nem constitui uma edição oficial.

## Azure

Preparação para Azure App Service no plano Linux existente: [plano, diagrama e procedimento de publicação](docs/DEPLOYMENT.md). Usar Node 24 (`.node-version`). O pipeline valida build e testes; a publicação é manual. Para gerar o ZIP após o build: `npm --ignore-scripts=false run package:azure`.
