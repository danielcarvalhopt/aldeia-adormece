# Verificação em telemóvel

## Wi-Fi e 5G no iPhone físico em 13 de dezembro de 2026

Usámos o Safari de um iPhone 18 Pro Max com iOS 27.2.1, ligado ao Mac por USB. A pessoa com o iPhone mudou de rede na Central de controlo e confirmou os ícones de 5G e Wi-Fi. O Inspetor Web permitiu comparar os ecrãs com as decisões recebidas pelos restantes participantes. Os ícones identificam a rede apresentada pelo iOS. Não conseguimos atribuir cada pacote a uma interface física.

A primeira tentativa ficou interrompida quando a janela de automatização do Safari fechou durante a mudança. A mesa manteve oito lugares e zero votos, pois a primeira escolha ainda estava por confirmar. Repetimos em separador normal, sem recarregar a página nas mudanças de rede.

| Ensaio com oito jogadores e um narrador | Observação |
| --- | --- |
| Jogador na versão pública | Selecionou Marta no Wi-Fi, confirmou em 5G e alterou para Duarte com o Wi-Fi novamente ativo. O histórico do narrador mostrou duas decisões no mesmo lugar, um único voto ativo e um só veredicto. |
| Narrador na versão pública | Viu duas escolhas diferentes dos lobos no Wi-Fi. Em 5G, o avanço ficou indisponível até à segunda confirmação. O guião passou pela Vidente e abriu a votação. Passou de 4 para 8 votos ao regressar ao Wi-Fi. O resultado de 7–1 deixou sete vivos e uma eliminada. |
| Cliente corrigido, carregado temporariamente no Safari, com o servidor público | Dois ecrãs no mesmo iPhone, com sessões de teste separadas, e sete jogadores virtuais. Na mudança para 5G ambos os canais fecharam com código 1006. O jogador manteve a escolha por confirmar. Após o regresso ao Wi-Fi, a alteração de Marta para Duarte conservou o total de cinco votos. A mesa terminou 7–1. Os dois ecrãs mostraram a eliminação de Marta. |

### Tempos da repetição

Medimos do evento de fecho de cada ligação até à primeira atualização da mesa na ligação seguinte. São medições de uma passagem de Wi-Fi para 5G, incluindo a espera de dois segundos antes da nova tentativa.

| Ecrã | Fecho em UTC | Mesa recuperada em UTC | Intervalo |
| --- | --- | --- | --- |
| Jogador | 02:14:27,993 | 02:14:30,701 | 2,708 s |
| Narrador | 02:14:28,019 | 02:14:31,090 | 3,071 s |

Quando o símbolo do Wi-Fi reapareceu, o Safari manteve os dois canais abertos. O jogador recebeu a confirmação da alteração em 221 ms e o narrador viu a atualização em 263 ms. Num controlo separado, simulámos o regresso à página guardada em cache para forçar novas ligações. Os dois ecrãs recuperaram a contagem de 4–1 sem repetir o voto. Não contámos esta simulação como uma mudança de rede.

### Cobertura local das correções

O [cliente](../src/room-connection.js) substitui uma ligação presa à rede anterior quando recebe o evento de regresso da rede, limita a abertura a dez segundos e consulta o estado da mesa antes de repetir uma decisão. Com suporte do [servidor](../server/index.js), um ecrã ativo sem atualizações durante oito segundos envia uma sonda e volta a ligar se passar mais quatro segundos sem resposta. A sonda não altera a partida nem envia mensagens aos restantes jogadores.

O servidor público ainda não anunciava suporte para a sonda neste ensaio. Validámos essa parte com cliente e servidor locais. Passaram 163 testes. Em WebKit e Chromium, o [teste de reconexão](../tests/ui/reconnect-flow.mjs) verificou por navegador 11 comandos interrompidos, dois observadores com ligações silenciosas e 34 decisões válidas ao longo de duas noites. Para repetir, executar `npm run build`, `npm test`, `node tests/ui/reconnect-flow.mjs` e `QA_BROWSER=webkit node tests/ui/reconnect-flow.mjs` com os navegadores do Playwright instalados.

### Validação da reconexão no Azure após a publicação

No [pacote publicado](DEPLOYMENT.md#estado-publicado-em-13-de-dezembro-de-2026), o servidor já anuncia suporte para a verificação de ligação. Retomámos uma sala criada antes do reinício com os mesmos oito jogadores, na mesma fase e com a mesma contagem. Em ligações seguras à app pública, os quatro pedidos de verificação só produziram respostas privadas. Repetir a entrada com a mesma chave conservou um lugar e um único registo.

No WebKit móvel, as interrupções foram provocadas apenas nos navegadores de teste. Na segunda noite, tanto o narrador como um dos lobos deixaram de receber o voto do outro lobo. Só o narrador recebeu os eventos de perda e regresso da rede. O lobo recuperou pela verificação automática. Ambos voltaram a mostrar a escolha «Não atacar». O histórico final incluiu quatro votos dos lobos, quatro confirmações, duas escolhas da Vidente, oito votos para a Insígnia e 16 votos da aldeia. O desempate começou vazio.

No Safari do iPhone 17e simulado com iOS 27.2, o [teste dos formulários](../tests/ios/SafariTests.swift) passou em 39,637 s. As 12 capturas incluem o teclado, os botões de criação e entrada, as notas privadas e a pesquisa de cartas. Nas tentativas iniciais, a abertura do Safari excedeu o tempo limite, o teste procurou «Quero narrar» antes do carregamento e, noutra tentativa, «Criar aldeia» ficou parcialmente coberto pela barra do teclado. Na repetição, com a página carregada e apenas um simulador ativo, os dois botões ficaram inteiramente visíveis após o gesto de deslocação. Não alterámos o formulário. Convém repetir este último caso sob carga.

Depois dos formulários, repetimos os [dois percursos de jogo](../tests/ios/GameplayTests.swift) no mesmo simulador contra a versão pública. O narrador concluiu a noite e a votação em 45,397 s. O jogador confirmou o voto em Marta e alterou para Duarte em 40,063 s. Estes ensaios usaram a ligação normal do simulador. A mudança física de rede foi medida antes da publicação.

## Recuperação de ligação em 13 de dezembro de 2026

### O que acontece quando a ligação cai

| Momento do corte | Resultado esperado |
| --- | --- |
| Antes de o servidor receber a entrada | A app volta a pedir o lugar com a mesma chave privada. |
| Depois de o servidor guardar a entrada, antes de chegar a sessão | O jogador recupera o mesmo lugar, marcado com «Tu». O narrador vê uma única entrada. |
| Entre a receção da sessão e o primeiro estado da mesa | O telemóvel retoma a sessão nova. Não volta à sala anterior. |
| Ao confirmar uma escolha ou uma alteração de voto | O ecrã indica que a confirmação está pendente. A app consulta a mesa antes de repetir qualquer pedido. |
| Depois de o servidor aceitar uma ação | A confirmação guardada com a partida evita repetir o poder, o voto ou o avanço do guião. |
| A votação já passou a desempate, o consenso mudou ou houve uma escolha mais recente | A confirmação antiga não é usada no novo contexto. O jogador recebe um aviso para rever a escolha. |
| O narrador retirou o jogador | Uma repetição automática não volta a admiti-lo. Outra pessoa que conheça o nome não consegue recuperar a sessão. |

O [cliente](../src/room-connection.js) aguarda até 10 segundos por uma resposta e volta a ligar ao fim de 2 segundos. Durante a recuperação, pode consultar-se o último estado da mesa. As ações que dependem do servidor ficam indisponíveis até à sincronização. Se a entrada ou a jogada continuar sem confirmação ao fim de **60 segundos**, a app deixa de a reenviar. Verificar a mesa quando a ligação regressar antes de tentar outra vez. O servidor pode ter recebido o pedido mesmo que a resposta se tenha perdido.

O [pedido pendente](../src/pending.js) só é recuperado no mesmo separador e dentro desse prazo. Um convite antigo deixa de se sobrepor à entrada manual noutra sala. Se o navegador bloquear o armazenamento, a recuperação depende de manter a página aberta. Sair da mesa ou cancelar a entrada interrompe as repetições futuras. Uma operação já aceite mantém-se válida.

### Diagnóstico e testes

No pacote anterior, `0a64108`, conseguimos deixar um jogador fora da partida depois de o servidor lhe reservar o lugar. Ao repetir o nome, recebia «Esse nome já está na aldeia». O Safari do simulador também ficou à espera de «A minha carta» com oito lugares já preenchidos. Quando o corte acontecia antes da gravação, o cliente recuperava a sessão mas perdia o pedido. Em WebKit foi necessário repetir à mão cinco ações diferentes.

A [verificação no servidor](../server/delivery.js) distingue cada escrutínio, mesmo quando o dia e a ronda continuam iguais. Cada sessão recebe apenas a confirmação da própria jogada mais recente. Uma alteração posterior noutra janela invalida um pedido antigo. O narrador tem de rever alterações aos lugares antes de iniciar e aos votos antes de concluir uma votação. As regras e o baralho mantêm-se.

| Ensaio local | Resultado |
| --- | --- |
| [Entrada](../tests/ui/join-flow.mjs) em WebKit e Chromium | Quatro recuperações por motor, incluindo recarregamento depois de um convite anterior. Verificámos ainda o nome ocupado, o cancelamento e a remoção pelo narrador. |
| [Partida](../tests/ui/reconnect-flow.mjs) em WebKit e Chromium | Um narrador, oito jogadores, duas noites e 11 cortes por partida. Em cada uma contámos 4 votos da alcateia, 4 confirmações do consenso, 2 escolhas da Vidente, 8 votos da Insígnia e 16 votos diurnos. As 34 decisões válidas ficaram registadas uma vez cada. |
| Voto em trânsito durante um empate 4–4 | O narrador abriu o desempate enquanto uma alteração de voto ainda não tinha chegado. O jogador recebeu o aviso e o novo escrutínio começou com 0 de 8 votos. |
| [Integração](../tests/delivery.integration.test.js) e [ligação do cliente](../tests/room-connection.test.js) | Reinício entre a gravação e a resposta, concorrência, respostas tardias, perda silenciosa, expiração, nova partida, privacidade e compatibilidade com clientes anteriores. |

### Repetir os testes de interrupção

Depois de instalar as dependências do projeto e os navegadores do Playwright, executar na raiz do repositório. Os testes criam os próprios servidores locais e salas temporárias. Os cortes afetam apenas as ligações dos navegadores de ensaio.

```sh
npm --ignore-scripts=false run build
npm --ignore-scripts=false test
for browser in webkit chromium; do
  QA_BROWSER="$browser" node tests/ui/create-flow.mjs
  QA_BROWSER="$browser" node tests/ui/join-flow.mjs
  QA_BROWSER="$browser" node tests/ui/reconnect-flow.mjs
done
```

### Poderes e votos em Safari

Os 19 cenários de cartas passaram no WebKit móvel. Para testar os poderes, um intermediário local interrompeu o primeiro envio de cada escolha e deixou passar a repetição, mas cortou a resposta depois da gravação. Isto provocou **42 cortes em 21 escolhas**, incluindo os ensaios da Bruxa, do Cupido e dos dois Apaixonados em mesas com 25 jogadores. Entre os casos verificados estiveram também o Caçador, a Herdeira, o Médium e a Raposa. Conferimos o histórico por personagem e por turno. Nenhuma escolha ficou duplicada. Os ensaios com cartas físicas também passaram.

No Safari do simulador iPhone 18 Pro com iOS 27.2, o narrador perdeu a resposta ao avançar o guião e ao encerrar a votação. Confirmámos que não saltou nenhuma fala e que o resultado foi anunciado uma vez. Noutra mesa, o jogador perdeu a resposta ao pedido de entrada, o primeiro envio do voto em Marta e a resposta à mudança para Duarte. A app recuperou nas três situações. Durante a confirmação pendente, deixou de afirmar que o voto anterior continuava a contar.

O [XCTest](../tests/ios/GameplayTests.swift) verifica agora no próprio ecrã o texto «Voto registado em», o nome e a seleção ativa. O Safari expõe a mensagem e o nome como elementos separados. O teste verifica em paralelo o voto recebido pelo narrador. O [procedimento habitual](#repetir-os-testes-de-safari) executa este percurso com ligação normal. Os cortes em Safari foram injetados localmente através de um intermediário de teste.

### Verificação da versão pública

Repetimos em WebKit contra o Azure as quatro interrupções na entrada e a partida com 11 cortes. Na primeira sala ficaram quatro jogadores distintos. Uma quinta tentativa com um nome já ocupado foi recusada. Na segunda, o narrador recebeu as 34 decisões válidas e o desempate começou vazio. Só interrompemos as ligações dos nossos navegadores de ensaio.

No Safari do simulador, com ligação normal ao Azure, o percurso do narrador passou em 62,340 s e o do jogador em 36,090 s. O narrador conduziu a noite e a votação. O jogador registou o voto em Marta e mudou-o para Duarte. Não simulámos uma mudança de operadora ou de Wi-Fi num iPhone físico.

## Criação de salas no Safari em 13 de dezembro de 2026

**Incidente.** Depois de sair de uma sala como jogador, o utilizador tocou em «Quero narrar» e «Criar aldeia». Ao fim de oito segundos, o formulário continuava aberto. O diagnóstico do XCTest mostra que a ligação WebSocket sofreu um reset às 01:03:42,392 UTC, cerca de 260 ms depois do toque. A nova ligação abriu às 01:03:44,610. A verificação das horas de criação no Azure não encontrou uma nova sala no intervalo da falha. Os registos não permitem atribuir a origem do reset ao Safari, à rede ou ao Azure.

**Causa.** O cliente ainda guardava a sessão anterior para permitir «Regressar à aldeia». Ao enviar o novo pedido, retirava a pausa dessa sessão. Se a ligação caísse antes da confirmação, perdia o pedido e, ao religar, recuperava a mesa anterior por trás do formulário. Se o servidor já tivesse gravado a sala, um segundo toque podia criar um duplicado. Os erros de gravação também podiam ficar escondidos atrás da janela.

**Reprodução e correção.** Em Safari no simulador iPhone 18 Pro com iOS 27.2, um intermediário local interrompeu a ligação 260 ms após o pedido. O pacote anterior voltou a pedir a sessão antiga e falhou na espera pelo bloco de notas. Com a correção, três pedidos criaram três salas distintas em 36,488 s. O primeiro foi normal, o segundo sofreu um corte antes de chegar ao servidor e o terceiro perdeu a resposta depois da gravação. Os dois últimos recuperaram sem outro toque. As [capturas locais](#evidência-local) ficam fora do Git.

| Momento da quebra | Resultado esperado |
| --- | --- |
| Antes de gravar | Reenviar o mesmo pedido e entrar na nova sala. |
| Depois de gravar, antes da confirmação | Recuperar a sessão de narrador da sala já criada, sem duplicar o histórico nem os jogadores. |
| Depois da confirmação, antes do primeiro estado | Retomar com a nova sessão, sem reenviar a criação. |
| Ligação indisponível após as tentativas | Mostrar o aviso no formulário e preservar o nome para nova tentativa. |

O [cliente](../src/room-connection.js) aguarda até 10 s por resposta, volta a ligar após 2 s e permite até duas novas tentativas automáticas de criação. A chave aleatória fica em memória enquanto o formulário estiver aberto. Fechar a janela interrompe as repetições futuras. Uma criação já gravada continua a existir. Recarregar a página antes da confirmação perde o pedido pendente. Esta limitação aplica-se à criação de salas. A entrada de jogadores e as decisões têm agora [recuperação própria](#recuperação-de-ligação-em-13-de-dezembro-de-2026).

### Repetir a regressão de criação

Usar a versão de Node indicada em `.node-version`, com as dependências e os navegadores do Playwright instalados. O [teste de interface](../tests/ui/create-flow.mjs) cria o seu próprio servidor local e usa dados temporários. Verifica as três interrupções, força uma falha de escrita e confirma que os erros de criação e de entrada ficam visíveis no formulário.

```sh
npm --ignore-scripts=false run build
node --test tests/room-connection.test.js tests/create.integration.test.js
QA_BROWSER=webkit node tests/ui/create-flow.mjs
QA_BROWSER=chromium node tests/ui/create-flow.mjs
```

### Validação no Azure

Na [versão pública `0a64108`](DEPLOYMENT.md#estado-publicado-em-13-de-dezembro-de-2026), criámos três salas consecutivas em Safari no iPhone 18 Pro simulado. Saímos de cada uma e repetimos o percurso com o mesmo nome. O XCTest confirmou três códigos distintos e acesso ao bloco de notas em 31,710 s. A ligação decorreu normalmente.

Noutro ensaio em WebKit contra o Azure, interrompemos apenas a ligação do navegador de teste nos três momentos indicados na tabela. O pedido de controlo e os três pedidos com interrupção deram origem a quatro salas. Confirmámos a contagem no servidor pelo nome único deste ensaio. A sessão nova foi usada em todas as recuperações.

### Evidência local

A comparação no simulador está em `output/safari-qa/criacao-20261213/index.html`. A primeira sequência mostra a falha e a recuperação com corte controlado no servidor local. A segunda mostra as três salas no Azure. As capturas e os diagnósticos ficam fora do Git.

## Guião no Safari após a correção de 13 de dezembro de 2026

Na [interface `a9018e8` publicada no Azure](DEPLOYMENT.md#histórico-da-interface-a9018e8-de-13-de-dezembro-de-2026), o texto do guião pode deslizar sem arrastar os botões. As ações ficam acima dos separadores do narrador e fora da área de leitura. No computador continuam junto do texto.

**Como reproduzir.** Em Safari, com a barra inferior expandida, conduzir uma noite com a alcateia e a Vidente. Confirmar o consenso e a escolha da Vidente. Sem deslizar a página, tocar em «Já li · continuar» e em «Abrir votação». Tentar encerrar sem votos, cancelar o fecho, receber os votos e concluir. Usar os [comandos do simulador](#repetir-os-testes-de-safari) para repetir automaticamente.

O [XCTest de partida](../tests/ios/GameplayTests.swift) verifica a presença do seletor de separadores do Safari, mede os botões antes de os usar e toca diretamente nas coordenadas do centro. Isto impede que uma deslocação automática do XCTest esconda o problema. Na reprodução local com o pacote anterior, «Já li · continuar» terminava no ponto 728 e os separadores começavam no 717. A sobreposição de 11 pontos fez o teste falhar.

**Resultados na versão pública.** No iPhone 18 Pro simulado em iOS 27.2, em retrato, «Já li · continuar» e «Abrir votação» passaram a terminar 17 pontos acima do primeiro separador. Ambos ficaram totalmente visíveis com a barra inferior do Safari expandida.

| Ações medidas no iPhone 18 Pro | Topo | Altura | Limite inferior | Início dos separadores |
| --- | ---: | ---: | ---: | ---: |
| Concluir e continuar, Já li · continuar | 652 | 48 | 700 | 717 |
| Iniciar 3 minutos, Eleger a Insígnia | 601 | 44 | 645 | 717 |
| Abrir votação, Encerrar votação, Adormecer a aldeia | 652 | 48 | 700 | 717 |

Na primeira tentativa pública, o formulário de criação ficou aberto após o toque e o teste não encontrou o bloco de notas em oito segundos. A [investigação posterior](#criação-de-salas-no-safari-em-13-de-dezembro-de-2026) confirmou a interrupção e a recuperação da sessão errada. O percurso do jogador passou nessa tentativa. Repetimos os dois percursos em salas novas.

- O narrador passou em 41,304 s. Acompanhou o desacordo e o consenso da alcateia, a Vidente, o amanhecer, a tentativa de fecho sem votos e o veredicto após os oito votos. Avançou sem deslizar o guião para encontrar os botões.
- O jogador passou em 34,844 s. Revelou e ocultou a carta de Aldeão, votou em Marta e mudou o voto para Duarte. Confirmámos ambas as escolhas no estado do narrador.
- No iPhone 17e simulado, o teste dos formulários dos dois perfis passou em 42,386 s. Incluiu a criação da sala, a persistência das notas privadas, a entrada com código, a pesquisa e a consulta de cartas. Confirmámos os teclados de texto e numérico.
- Repetimos a partida do narrador no iPhone 17e (390 × 844) com a barra inferior expandida. O percurso passou em 36,049 s. Os botões principais ocuparam os pontos 622 a 670 e os separadores começaram no 687. A margem de 17 pontos foi igual à do iPhone 18 Pro (402 × 874).

O Safari ocupou um lugar de cada vez em salas com oito jogadores. Os restantes participantes usaram WSS. A galeria local em `output/safari-qa/guiao-20261213/index.html` compara cinco momentos de duas partidas públicas. As capturas e os resultados do XCTest ficam fora do Git. Não testámos num iPhone físico.

**Cobertura adicional.** O [teste de interface](../tests/ui/guide-flow.mjs) verifica o centro e as quatro extremidades de cada botão, a altura mínima de 44 px e a posição em relação ao texto e aos separadores. Inclui a Menina, o consenso, a ajuda expandida, a troca de separador, o temporizador, a eleição da Insígnia, a votação e a noite seguinte. Passou em Chromium e WebKit locais e em WebKit contra o Azure. Usa áreas de 320 × 568, 402 × 710, 844 × 332 e 1024 × 768. O ensaio horizontal é em WebKit, fora do simulador iOS.

Com o servidor de teste local em execução e os navegadores do Playwright instalados, repetir com os comandos seguintes.

```sh
QA_BROWSER=webkit BASE_URL=http://127.0.0.1:3018 node tests/ui/guide-flow.mjs
QA_BROWSER=chromium BASE_URL=http://127.0.0.1:3018 node tests/ui/guide-flow.mjs
```

## Safari no Azure em 13 de dezembro de 2026

Este é o registo histórico da [versão `2b53342`](DEPLOYMENT.md#histórico-da-publicação-integral-2b53342-de-13-de-dezembro-de-2026), anterior à correção do guião. Testámos em Safari no simulador iOS 27.2, em retrato. O XCTest interagiu com os controlos da página pública. Os três percursos passaram.

| Dispositivo simulado | Percurso | Duração | Capturas |
| --- | --- | ---: | ---: |
| iPhone 17e · 390 × 844 | Formulários nos dois perfis | 46,779 s | 12 |
| iPhone 18 Pro · 402 × 874 | Narrador em jogo | 37,134 s | 9 |
| iPhone 18 Pro · 402 × 874 | Jogador com a carta de Lobeco | 36,892 s | 9 |

**Formulários.** Criámos uma aldeia, escrevemos e guardámos notas privadas e confirmámos a persistência ao mudar de separador. O jogador entrou pelo código numérico e nome, procurou a Vidente, abriu o detalhe e regressou à carta. O teclado foi verificado na criação, nas notas, no código, no nome e na pesquisa. Os botões de submissão ficaram acessíveis ao deslocar o formulário.

No primeiro ensaio local, o teste tentou tocar em «Done» quando o Safari já estava a fechar o teclado após guardar as notas. O [teste corrigido](../tests/ios/SafariTests.swift) aguarda o desaparecimento do botão antes de decidir se é preciso tocar. A verificação da altura do teclado mantém-se. O reteste local passou em 43,478 s antes do ensaio no Azure.

**Narrador.** Duas propostas incompatíveis deram lugar ao consenso de não atacar. Verificámos a confirmação pendente, o bloqueio após a segunda confirmação, o guião da Vidente e o amanhecer. Tentámos encerrar a votação sem votos, voltámos à votação e só concluímos depois de receber os oito votos. A aldeia eliminou Marta.

**Jogador.** Noutra sala, o Lobeco escolheu e confirmou «Não atacar nesta noite». O jogador revelou e ocultou a carta, votou em Marta e alterou a seleção para Duarte. Enquanto a alteração estava pendente, a interface indicou que continuava a contar o voto em Marta. Confirmámos no estado do narrador os dois votos sucessivos e a eliminação de Duarte no veredicto.

**Limites.** Nas duas salas de jogo, o Safari ocupou um lugar de cada vez e os outros lugares usaram clientes WSS. Com a barra inferior do Safari expandida, foi preciso deslocar o guião para tocar em «Já li · continuar» e «Abrir votação». Ambos funcionaram. Não testámos iPhone físico, orientação horizontal ou uma mesa inteira de iPhones. As capturas e os resultados XCTest ficam fora do Git. A cópia local da galeria está em `output/safari-qa/azure-20261213/index.html`.

### Repetir os testes de Safari

Usar uma sessão descartável do simulador em inglês com o teclado de software ativo. Seguir a [preparação do XCTest](#safari-ios--teclado-e-formulários-7-de-dezembro-de-2026) e instalar as dependências do projeto. Definir os UUID dos dispositivos iniciados a partir de `xcrun simctl list devices booted`. Os comandos seguintes criam salas no Azure.

```sh
URL=https://aldeia-adormece-dc.azurewebsites.net
bash tests/ios/run.sh "$UUID_17E" "$URL"
bash tests/ios/run-play.sh "$UUID_18_PRO" "$URL"
```

O [teste de partida](../tests/ios/GameplayTests.swift) usa um [servidor auxiliar local](../tests/ios/relay.mjs) em `127.0.0.1:3192` para coordenar os restantes participantes. O [script](../tests/ios/run-play.sh) encerra o auxiliar e guarda os resultados em `tmp/safari-play-*/`. O sorteio da carta é real e pode produzir um Aldeão, Lobeco ou Vidente. Para ensaiar localmente, servir o pacote de produção em `http://127.0.0.1:3191` com uma pasta de dados descartável e usar esse URL nos dois comandos.

Repetimos o script de partida do repositório contra o ZIP do CI servido localmente. Os dois percursos passaram novamente, em 30,020 s como narrador e 27,605 s como jogador. Nesse sorteio o jogador foi Aldeão.

### Verificação complementar em WebKit

Em duas outras salas no Azure, com narrador e oito jogadores em janelas de 320 × 568, o [teste de interface](../tests/ui/motion-flow.mjs) passou com os dois percursos. Um cobriu Cupido, reconhecimento do par, consenso, poções guardadas, Caçador e dois empates de 3–3. O outro confirmou o uso das duas poções da Bruxa em alvos distintos. O WebKit do Playwright é uma verificação separada do Safari no simulador.

```sh
npx playwright install webkit
export BASE_URL=https://aldeia-adormece-dc.azurewebsites.net
QA_BROWSER=webkit node tests/ui/motion-flow.mjs
QA_BROWSER=webkit QA_USE_POTIONS=1 node tests/ui/motion-flow.mjs
```

## Histórico de 7 de dezembro de 2026

App testada: https://aldeia-adormece-dc.azurewebsites.net, sala de teste 400428. Navegador Chromium com viewport de 390 × 844 e 320 × 568. Esta primeira revisão usou emulação, não um iPhone/Android físico. O teclado nativo e o Safari foram posteriormente verificados no simulador iOS, na secção Safari abaixo.

## Percurso executado na versão publicada

- Narrador e oito jogadores em sessões separadas: criação, convite, lobby e cartas.
- Guião e estado da mesa; consulta da própria carta e do catálogo.
- Alcateia: desacordo entre dois Lobos, mudança de alvo, consenso e confirmação de ambos, bloqueio dos votos e avanço pelo narrador.
- Bruxa: guardar ambas as poções; Vidente: escolher alvo e receber resultado.
- Caçador: eliminação pela alcateia, escolha e confirmação do disparo pelo jogador, conclusão pelo narrador e registo da causa da morte.
- Votação diurna e vitória da aldeia.
- Nova partida com Cupido: escolha de duas pessoas, revisão e confirmação, reconhecimento privado pelos dois apaixonados.

## Problemas reproduzidos e corrigidos

1. Pesquisar `cacador` não encontrava `Caçador`. A pesquisa ignora acentos e espaços exteriores.
2. Sair do bloco de notas apagava o rascunho. O rascunho fica no sessionStorage do separador, separado por sala e associado à versão guardada. Navegação e recarregamento preservam-no; a interface distingue rascunho de notas guardadas no servidor.
3. Percorrer os créditos num ecrã pequeno fazia desaparecer o botão Fechar. O controlo tem agora uma área de 44 × 44 e permanece visível no topo do modal durante a rolagem.
4. O botão Compreendi dos apaixonados apenas abria uma segunda confirmação. Agora envia o reconhecimento diretamente. Escolhas com alvos (Cupido, Caçador e outros poderes) continuam a ter revisão antes da confirmação definitiva.

## Verificação das correções

- Build e 77 testes automatizados aprovados, incluindo recuperação e isolamento de rascunhos.
- Navegador local: pesquisa sem acentos, mudança de separador e reload com rascunho, gravação das notas, créditos percorridos até ao fim em 320 × 568 e fecho sem voltar ao topo.
- Formulário de reconhecimento dos apaixonados: um toque por pessoa, ambos confirmados no ecrã do narrador; a revisão de alvos do Cupido mantém-se.

## Publicação e reteste

Interface `6286c605a08dd2e600f3cdaf7ee65845570d2fa8`, [CI aprovado](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/47811247913). Publicação estática sem restart: novos JS/CSS primeiro, `dist/index.html` no fim. Conteúdo HTTP dos três ficheiros comparado por SHA-256 com o artefacto do CI.

Reteste no Azure: pesquisa `cacador`, rascunho após mudar de aba e recarregar, gravação confirmada no servidor e fecho do modal depois de percorrer os créditos até ao fim em 320 × 568. Sem erros de consola nos dois ecrãs inspecionados. A confirmação simples foi validada no navegador local antes de publicar; o fluxo original do Cupido e dos apaixonados foi percorrido na app pública durante a revisão.

## Safari iOS — teclado e formulários (7 de dezembro de 2026)

Teste nativo com XCTest e `simctl`, Safari no simulador iPhone 17e, iOS 27.2,
390 × 844 pontos. Não é emulação Chromium; não substitui um teste em iPhone físico.

Problemas reproduzidos e corrigidos:
- Campos com menos de 16 px provocavam zoom automático, incluindo as notas.
- O modal mantinha a altura do layout com o teclado aberto, tapando a submissão.
  Agora acompanha a altura e o deslocamento de `visualViewport`, permite scroll
  e traz o campo focado para a área visível ao alternar entre código e nome.
- A barra de navegação sobrepunha-se aos controlos inferiores do Safari depois
  de fechar o teclado. A página respeita os limites do browser e usa `svh`.
- As notas ficavam numa área demasiado pequena e deslocada ao abrir o teclado.
  Durante a edição, o conteúdo ocupa a área disponível, sem cabeçalho/separadores;
  estes regressam ao fechar o teclado. O zoom manual continua permitido.

Cenários XCTest: criar sala; escrever e guardar notas e verificar persistência
entre separadores; sair e entrar como jogador usando teclado numérico e alfabético;
pesquisar uma carta; abrir o detalhe e regressar à navegação. As capturas incluem
teclado visível e botões após scroll. O teste cria uma sala descartável no destino.

Para repetir num Mac com Xcode, runtime iOS e simulador já iniciado:

```sh
# Dependência apenas do gerador do projeto XCTest, não da aplicação.
gem install --user-install xcodeproj --version 1.28.1
xcrun simctl list devices booted
bash tests/ios/run.sh UUID_DO_SIMULADOR http://127.0.0.1:3017
# Usar a URL Azure para verificar a versão publicada.
```

O script guarda `.xcresult` e capturas em `tmp/safari-xctest-*/`. O Safari do
simulador deve estar em inglês (os botões nativos, como Done, são localizados).
São necessários teclado de software ativo e acesso à app no endereço escolhido.

Resultado: os 78 testes Node passaram no CI `47815373632`; o cenário XCTest
completo passou localmente e novamente contra a app Azure com a interface
`547e9e2` (12 capturas, criação/entrada/edição/pesquisa/detalhe/navegação).
Na verificação pública, os campos de criação e nome do jogador foram também
validados acima da barra de acessórios do teclado. Evidência local desta sessão:
`tmp/safari-xctest-20261207-120145/results.xcresult` e capturas exportadas em
`output/safari-qa/public-*.png`. Não foi testado um iPhone físico nem orientação
horizontal nesta revisão.


## Tentativa pós-deployment — 10 de dezembro de 2026

A versão `e9ee8e063ac603316f4ab2f70a6541e47141c419` foi publicada e verificada no Azure, com 91 testes Node e duas integrações do ZIP no CI, hashes públicos iguais ao artefacto e uma partida pública completa por WSS. Ver [deployment](DEPLOYMENT.md).

A repetição do XCTest no iPhone 17e / iOS 27.2 contra a URL Azure **não foi aprovada**. Nas duas tentativas, a asserção de teclado visível em `SafariTests.swift:15` falhou: o teclado reportado começava em y=888, fora da altura 844 do ecrã. A captura mostrava o formulário de criação e a barra de acessórios do Safari, sem o teclado completo. Desativar a preferência de teclado físico e reiniciar o simulador não resolveu a condição. Não foram enfraquecidas as asserções nem alterado o código publicado para contornar o teste.

Evidência local: `tmp/safari-xctest-20261210-022430/results.xcresult`, `tmp/safari-xctest-20261210-022623/results.xcresult` e `tmp/safari-azure-keyboard-check.png`. A preferência temporária foi removida e o simulador de teste foi encerrado.

## Teclado de software no Device Hub

Em 12 de dezembro de 2026 reproduzimos a falha no iPhone 17e com iOS 27.2. Para recuperar o teclado, abrir o dispositivo no Device Hub, tocar num campo editável do Safari e, se só aparecer a barra de acessórios, usar **Device → Keyboard → Toggle Software Keyboard**. Confirmar que as teclas estão visíveis antes de repetir o comando acima. A opção funciona como interruptor. Não a usar se o teclado já estiver aberto.

O XCTest passou duas vezes contra o Azure (41,026 s e 36,359 s). O segundo ensaio substituiu a pausa fixa por uma espera de até seis segundos até que o teclado ocupe mais de 100 pontos de altura dentro do ecrã. O teste guarda a captura também quando a espera expira. O limiar é específico deste ensaio em retrato.

Cada execução produziu 12 capturas do Safari. As pastas locais são `tmp/safari-xctest-20261212-203100` e `tmp/safari-xctest-20261212-203259`. Ver [cenários e limites](UI-20-AGENTS-QA.md). O ensaio cobre formulários, navegação e consulta de cartas no simulador. A partida multijogador usou Chromium em janelas móveis.

## Interface c29b713 no Azure

Depois das [cinco melhorias visuais e duas partidas com votos divididos](UI-MOTION-QA.md), o mesmo teste de Safari passou na versão candidata local em 34,373 s e na versão publicada em 36,102 s. A execução pública gerou 12 capturas em `tmp/safari-xctest-20261212-204951/screenshots/`. Verificámos visualmente o teclado de texto nas notas do narrador e o teclado numérico na entrada do jogador. As animações das partidas foram validadas em Chromium mobile.

## Interface 302e1fe no Azure

Em 12 de dezembro de 2026, depois da publicação, o XCTest passou em 39,116 s no Safari do iPhone 17e simulado. Verificou o teclado na criação da sala, a escrita e persistência das notas, a entrada por código e nome, a pesquisa de cartas, o detalhe da Vidente e o regresso à navegação. O teste produz 12 capturas. As [15 partidas completas](UI-15-GAMES-QA.md) decorreram separadamente em Chromium mobile local.

## Versão 9c621e1 no Azure

Em 12 de dezembro de 2026, o Safari no iPhone 17e simulado (iOS 27.2) concluiu o XCTest em 38,903 s. O percurso incluiu teclado na criação, notas do narrador, código, nome, pesquisa, detalhe e regresso à navegação. Os ensaios da Bruxa e do desempate correram em Chromium mobile. Ver [resultados da campanha](UI-WITCH-QA.md).
