# Interações e votos divididos · 12 e 13 de dezembro de 2026

## Restantes cartas e Insígnia

[Ver os 19 vídeos por carta](../output/video/cartas/index.html) · [Créditos do jogo, ilustrações e banda sonora](../CREDITOS.md)

A galeria local abre no navegador. Cada MP4 mostra duas sessões da mesma sala com o narrador à esquerda do jogador. Os botões de capítulo permitem rever uma decisão. Em ecrãs estreitos, «Narrador» e «Jogador» ampliam cada perspetiva no mesmo instante da gravação. «Ambos» repõe a vista lado a lado. Para ver a galeria sem o repositório, extrair o ZIP completo e abrir `index.html`.

### O que observar

A revisão fica no telemóvel de quem escolhe. O selo surge quando a app recebe a confirmação do servidor. Só então o narrador vê a escolha privada e a indicação de leitura. As respostas e mudanças de identidade ficam fechadas até ao toque do destinatário. Os gestos podem ser substituídos por estados estáticos com a preferência de movimento reduzido.

| Vídeo | Ação e consequência na gravação |
| --- | --- |
| [Raposa](../output/video/cartas/raposa.mp4) | A escolha do centro desenha o trio de vizinhos vivos. O olho revela perigo sem identificar o Lobo. |
| [Médium](../output/video/cartas/medium.mp4) | A pessoa eliminada envia «D» por uma terceira sessão. O Médium abre o envelope. O guião só confirma a entrega. |
| [Javali](../output/video/cartas/javali.mp4) | A alcateia abstém-se. O Javali fareja perigo e o narrador anuncia-o sem identificar o vizinho. |
| [Menina](../output/video/cartas/menina.mp4) | O narrador regista que foi vista a espreitar. A Menina morre em vez da vítima e recebe a explicação em privado. |
| [Ratazana](../output/video/cartas/ratazana.mp4) | O Lobo infetado deixa de caçar na noite seguinte. A aldeia só descobre o nome no segundo amanhecer. |
| [Menino Selvagem](../output/video/cartas/menino-selvagem.mp4) | Escolhe Marta como Modelo. Quando ela morre, a mensagem privada confirma a mudança de equipa. |
| [Ladrão](../output/video/cartas/ladrao.mp4) | Abre as reservas, escolhe o Lobeco e confirma a nova carta em privado. |
| [Careto](../output/video/cartas/careto.mp4) | Troca a própria carta com a de Duarte. O dorso protege as novas identidades. |
| [Herdeira](../output/video/cartas/herdeira.mp4) | Decide herdar antes de conhecer a identidade da pessoa eliminada. A carta vira-se quando a Herdeira a consulta. |
| [Lobeco](../output/video/cartas/lobeco.mp4) | Vê o voto do outro Lobo e confirma o consenso. A última confirmação bloqueia o alvo. |
| [Lobo Alfa](../output/video/cartas/lobo-alfa.mp4) | Poupa a vítima. A maldição é comunicada em privado e a aldeia acorda sem vítimas. |
| [Lobo Judas](../output/video/cartas/lobo-judas.mp4) | Trai outro Lobo. O anúncio público omite a autoria. |
| [Lobo Vermelho](../output/video/cartas/lobo-vermelho.mp4) | Escolhe uma segunda vítima. O guião reúne os dois nomes ao amanhecer. |
| [Polícia](../output/video/cartas/policia.mp4) | Prende Marta e dá imunidade a Duarte. O guião distingue quem não pode falar nem votar de quem não pode receber votos. |
| [Inquisidor](../output/video/cartas/inquisidor.mp4) | Acerta nos dois Lobos. A acusação dá a vitória à aldeia. |
| [Caçador](../output/video/cartas/cacador.mp4) | Escolhe quem leva consigo antes da despedida. O narrador recebe a consequência depois de concluir a chamada. |
| [Aldeão](../output/video/cartas/aldeao.mp4) | Muda o voto de Marta para Duarte. A contagem muda após confirmar o novo voto. |
| [Bêbado](../output/video/cartas/bebado.mp4) | A aldeia elimina-o no primeiro dia. O desfecho explica a vitória individual. |
| [Insígnia](../output/video/cartas/insignia.mp4) | O portador eliminado escolhe Marta. O símbolo passa entre os dois nomes. É uma função adicional, independente da carta. |

### Validação local de 13 de dezembro de 2026

- Os 19 cenários passaram em Chromium a 390 × 844 e em WebKit a 320 × 568. O [preparador de salas](../tests/ui/cards/fixtures.mjs) usa o motor do jogo e lugares definidos para chegar a cada decisão com oito jogadores, ou quinze no Lobo Vermelho. A partir desse ponto, o [percurso de interface](../tests/ui/cards/tour.py) abre as sessões necessárias e usa os controlos da app. A votação anterior e a distribuição das cartas ficam fora da gravação. São ensaios dirigidos com toque emulado em servidor local, sem dispositivos físicos ou salas do Azure.
- O [ensaio com narrador e 25 jogadores](../tests/ui/roles-flow.mjs) cobre o último lugar da mesa, o trio circular, o regresso após consultar as cartas, a ocultação da troca e o movimento reduzido. Detetámos controlos duplicados ao regressar à escolha. A correção dá chaves distintas aos painéis de resposta e de decisão. Também foram revistos o campo da letra, os nomes longos e o alinhamento dos símbolos animados.
- Os [testes do motor](../tests/role-outcomes.test.js) validam os destinatários e o momento da divulgação, incluindo perda do faro, Modelo, maldição, infeção e herança. A bateria completa passou com 143 testes. Repetiram-se os testes de interface da alcateia, Cupido, Bruxa, Vidente e Insígnia.
- Os vídeos têm 85 capítulos e cerca de 5 min 21 s no total. A montagem usa os tempos das duas capturas de Chromium. Os círculos de toque, as legendas e a música foram acrescentados na montagem. As animações vêm da app. Verificámos a descodificação integral dos 19 MP4 em H.264 e AAC a 1440 × 1080 e 30 fotogramas por segundo.

### Correções após a revisão dos 19 vídeos

Revimos as duas perspetivas em cada mudança de capítulo e nos momentos de toque. Regravámos os 19 cenários depois das correções. Os tempos abaixo referem-se à primeira versão.

- **Lobo Vermelho** — Nos primeiros quatro segundos, Marta já era a vítima da alcateia e aparecia entre os alvos possíveis. Agora a app exclui a primeira vítima e o servidor rejeita a repetição, em conformidade com a página 9 do [livro de regras](../public/assets/livro-regras.pdf). Se a alcateia se abstiver, continuam disponíveis todos os alvos elegíveis.
- **Alcateia e Menina** — O painel distingue a falta de voto da falta de confirmação. Depois do consenso confirmado, os alvos deixam de ser interativos. Aos oito segundos do vídeo da Menina, a mudança de vítima era difícil de ler. O narrador vê agora quem foi vista e quem morre, sem alterar o histórico de votos dos Lobos. Corrigimos também o corte da barra da mesa.
- **Ladrão, Raposa e Médium** — Manter a carta exige uma escolha explícita quando as regras o permitem. As reservas e a ajuda cabem melhor no ecrã pequeno. A Raposa vê o centro do trio uma só vez. No início da chamada do Médium, a espera e a carta passaram a aparecer uma por cima da outra, sem sobreposição.
- **Herdeira e Ratazana** — A sucessão depois da votação mostra «Veredicto» e o dia correto. No vídeo da Ratazana, a votação abria e fechava em cerca de um quarto de segundo. O narrador pode agora rever quantos votos faltam e voltar à votação antes de confirmar o fecho antecipado. Com os votos completos basta um toque.
- **Gravação e galeria** — O círculo de toque termina no controlo acionado, antes de o ecrã mudar. Aumentámos o tempo de leitura das decisões e o salto de capítulo volta a colocar o vídeo à vista. Testámos os 19 ficheiros na galeria local a 1350 × 910 e na cópia extraída do ZIP a 390 × 844 e 320 × 568. Alternar entre narrador, jogador e ambos mantém o instante da reprodução.

### Repetir os cenários das cartas

Na raiz do projeto, com Node 24, dependências npm instaladas, Python 3.12 e FFmpeg com libx264 e AAC. Usar uma pasta nova para cada série. As salas descartáveis incluem credenciais de teste e nunca devem ser publicadas.

```sh
npm run build
mkdir -p tmp
python3 -m venv tmp/cards-venv
source tmp/cards-venv/bin/activate
python -m pip install playwright==1.58.0
python -m playwright install chromium webkit
export CARD_TEST_DIR="$(mktemp -d "$PWD/tmp/cards-XXXXXX")"
export BASE_URL=http://127.0.0.1:3410
node tests/ui/cards/fixtures.mjs
PORT=3410 NODE_ENV=production DATA_DIR="$CARD_TEST_DIR/data" node server/index.js &
server_pid=$!
# Depois de o servidor indicar que está a escutar
python tests/ui/cards/tour.py repeat
python tests/ui/cards/tour.py mobile
python tests/ui/cards/tour.py record
kill "$server_pid"
```

Os modos usam salas separadas. Para ensaiar só duas cartas, por exemplo, usar `python tests/ui/cards/tour.py mobile raposa careto`. Para montar a coleção completa depois de gravar todos os cenários, executar os comandos seguintes. Por defeito a montagem substitui os MP4 correspondentes em `output/video/cartas`. A variável `CARD_VIDEO_DIR` permite escolher outra pasta.

```sh
for pasta in "$CARD_TEST_DIR"/*/timing.json; do
  python tests/ui/cards/mix.py "$(basename "$(dirname "$pasta")")"
done
python tests/ui/cards/gallery.py "$CARD_TEST_DIR/Cartas-em-jogo.zip"
```

## Vidente

[Vídeo de 46 segundos com o narrador e a Vidente lado a lado](../output/video/A-Vidente.mp4). Gravação local de 13 de dezembro de 2026 com oito jogadores em Chromium móvel a 390 × 844. Os dois ecrãs partilham a mesma linha temporal. O vídeo omite a votação diurna e a preparação do segundo ataque. Os indicadores de toque, as legendas e a [música de João Neves](../CREDITOS.md) foram acrescentados na montagem. As animações são da app.

| Momento | Ação na partida |
| --- | --- |
| 00:02 | A alcateia escolheu Rita. O narrador chama a Vidente. Tiago seleciona Marta e revê o nome antes de confirmar. |
| 00:09 | O narrador vê a escolha em privado e a indicação «Lê agora». O olho continua fechado nos dois ecrãs. |
| 00:12 | O narrador termina a chamada. A Vidente recebe «Tens uma resposta» e o narrador vê «Resposta entregue». |
| 00:14 | Tiago toca em «Revelar a visão». O olho abre em 320 ms e aparece «Marta é Lobo». A visão só indica a equipa nessa noite. |
| 00:20 | Tiago já ocultou a visão. O narrador abre a resposta numa janela privada que cobre o guião. |
| 00:26 | A aldeia eliminou Miguel. A alcateia escolhe Inês na segunda noite. Tiago investiga Duarte. |
| 00:40 | Tiago revela «Duarte é Aldeão» e volta a ocultar a visão. Pode consultar a primeira noite em «Visões anteriores». |

O [teste com 25 jogadores](../tests/ui/seer-flow.mjs) usa 26 sessões móveis independentes em Chromium a 320 × 568. Verifica a escolha no fundo da lista, o regresso após consultar as cartas, a revisão, a entrega e a privacidade nos outros 24 ecrãs. Simula a mudança de visibilidade da página e ativa o movimento reduzido. O olho deve abrir imediatamente nessa preferência, sem transições. O [teste com oito cartas físicas](../tests/ui/seer-offline.mjs) cobre a resposta a transmitir em privado pelo narrador e a opção de passar a segunda noite.

No primeiro ensaio de 320 × 568, ao reabrir a visão, a resposta podia sair da área visível e o botão ainda registava uma transição. O painel passa a deslocar-se apenas o necessário para caber no ecrã e a abertura é imediata com movimento reduzido. O cenário passou também ao consultar a resposta durante a votação e ao regressar à primeira visão na noite seguinte.

Em duas salas adicionais com oito jogadores, uma em Chromium a 390 × 844 e outra em WebKit a 320 × 568 com nomes longos, recarregámos a página na segunda manhã. As visões das duas noites mantiveram-se disponíveis e fechadas até à consulta. Os testes usaram navegadores com toque e dimensões móveis simuladas. A publicação no Azure e os testes em dispositivos físicos ficam fora deste ensaio.

Os [testes do servidor](../tests/seer-state.test.js) cobrem a entrega, a persistência, a Herdeira e a separação da resposta da Raposa. A escolha de passar não cria uma visão. A informação prévia continua consultável na mesa e no bloco de notas do narrador através dos registos privados dos jogadores.

## Bruxa

[Vídeo com o narrador e a Bruxa lado a lado](../output/video/A-Bruxa.mp4). O vídeo mostra 46 segundos de duas noites da mesma partida local, com oito jogadores em Chromium a 390 × 844. Os dois ecrãs partilham a mesma linha temporal. O vídeo omite a votação diurna e a preparação do segundo ataque. Os toques, as legendas e a [música de João Neves](../CREDITOS.md) foram acrescentados na montagem. As animações dos frascos vêm da app.

- Na primeira noite, a alcateia ataca Marta. Duarte, que recebeu a carta da Bruxa, usa a cura. O frasco verte uma vez. Ao regressar das cartas, continua vazio. Marta deixa de ser um alvo válido para o veneno. Duarte guarda a segunda poção e os oito jogadores acordam vivos.
- A aldeia elimina Tiago durante o dia. Na segunda noite, a alcateia ataca Rita. O narrador mantém o chamamento da cura, mesmo estando esgotada. A Bruxa usa o veneno em Leonor. Rita e Leonor morrem e restam cinco jogadores.
- A utilização fica decidida quando o servidor aceita a escolha. Os efeitos são aplicados quando o narrador avança. A carta pessoal mostra a reserva de poções ao ser revelada entre chamadas. O guião público nunca inclui a escolha privada. Mantêm-se as [regras das poções](UI-WITCH-QA.md#o-que-diz-o-livro).

O [teste da Bruxa pela interface](../tests/ui/witch-flow.mjs) começa com oito cartas físicas. A alcateia decide não atacar, a cura não tem alvos e o narrador regista a decisão de guardar ambas as poções. Na segunda sala, com 25 jogadores e um narrador a 320 × 568, a Bruxa cura-se, recarrega a página e confirma que o frasco se mantém vazio. O teste verifica a exclusão da pessoa curada, a seleção do último nome, o regresso após consultar as cartas, a revisão, o veneno guardado, o movimento reduzido e a consulta da carta privada ao amanhecer.

O [teste das duas poções na mesma noite](../tests/ui/motion-flow.mjs) também verifica que a pessoa curada pode votar. Os [testes do servidor](../tests/witch-state.test.js) verificam as permissões por jogador, a recuperação do estado depois de reiniciar e a herança da carta.

Em WebKit a 320 × 568, o ensaio de duas noites com nomes compridos detetou que a lista de vítimas alargava o guião no segundo amanhecer. A repetição confirmou que o texto cabe no ecrã do narrador e no da Bruxa. Os testes usam as dimensões e o toque de um telemóvel emulado.

## Cupido e Apaixonados

[Ver o narrador, o Cupido e os dois Apaixonados lado a lado](../output/video/Cupido-e-Apaixonados.mp4). O vídeo acompanha 35 segundos da primeira noite numa sala local com oito jogadores. Os quatro ecrãs de Chromium a 390 × 844 pertencem à mesma partida. A montagem conserva os tempos de cada sessão e acrescenta os indicadores de toque, as legendas e a [banda sonora de João Neves](../CREDITOS.md).

| Tempo | O que observar |
| --- | --- |
| 00–09 s | O Cupido escolhe um nome, consulta as cartas e retoma a seleção. A app conserva a posição na lista durante este chamamento. A escolha parcial fica apenas na memória do dispositivo. |
| 09–17 s | As duas pontas do fio aproximam-se na revisão. Depois de o servidor aceitar a escolha, o coração fecha em 340 ms. O narrador recebe o par numa zona privada, separada do guião. |
| 17–26 s | Cada Apaixonado decide quando revelar o nome do outro. O primeiro toque deixa o outro ecrã intacto. A restante aldeia continua a dormir. |
| 26–35 s | «Compreendi» volta a ocultar o nome. O narrador vê 0/2, 1/2 e 2/2. Só com ambas as respostas se destacam a frase de fecho e o botão «Já li · continuar». |

O [ensaio de interface](../tests/ui/cupid-flow.mjs) usa uma sala com oito jogadores de cartas físicas e outra com 25 jogadores e um narrador em Chromium a 320 × 568. Cobre a correção da escolha, a consulta de cartas, o regresso ao guião, a janela «Poder» aberta quando chega a chamada, a revelação individual, o movimento reduzido e a privacidade de um Aldeão. Os toques passam pelos controlos da app. A mudança de visibilidade da página é simulada para verificar que o resguardo aparece e o nome volta a ficar oculto.

Um segundo ensaio com oito jogadores em WebKit a 320 × 568 usou nomes compridos e percorreu o chamamento até à alcateia. Ambos os motores usaram ecrãs móveis emulados. Os [testes do servidor](../tests/cupid.test.js) cobrem também a escolha do próprio Cupido, respostas guardadas após reconexão e a rejeição de listas com nomes repetidos ou alvos a mais.

## Votação da alcateia

[Ver o narrador e dois Lobos em simultâneo](../output/video/A-Alcateia.mp4). O vídeo de 32 segundos usa três capturas da mesma sala local com oito jogadores em Chromium, a 390 × 844. Os círculos de toque, as legendas e a música foram acrescentados na montagem. As animações do jogo vêm da interface.

- O anel exterior fecha quando as escolhas coincidem. Cada confirmação preenche parte do anel interior. A linha alterada recebe destaque durante 440 ms na versão atual.
- Aos 16 segundos, Bruno muda de alvo. O anel abre e o aviso de confirmação anulada mantém-se até haver novo acordo, mesmo após reconexão. Só o narrador e os Lobos vivos recebem os dados da votação.
- Aos 24 segundos, a última confirmação bloqueia o voto. O selo aparece durante 400 ms e o narrador recebe «Lê agora» junto à frase de fecho. Voltar ao separador não repete o selo.

O [teste com 25 jogadores](../tests/ui/pack-flow.mjs) usa 26 sessões móveis em Chromium a 320 × 568. Os cinco Lobos escolhem o último nome. Dois confirmam, outro muda para «Não atacar» e todos têm de voltar a concordar e confirmar. O teste verifica a posição dos controlos, a privacidade de um Aldeão, a volta ao guião e o movimento reduzido. Para testar o resguardo privado, simula a mudança de visibilidade do navegador. Os votos passam pelos botões. Um ensaio adicional em WebKit a 320 × 568 cobriu oito jogadores e nomes longos.

## Ensaios anteriores

A versão da interface `c29b713` inclui as correções do [primeiro ensaio](UI-20-AGENTS-QA.md) e cinco melhorias de interação. As regras do servidor mantêm-se.

| Interação | Comportamento | Verificação |
| --- | --- | --- |
| Mudança de fase | A fase e o número da ronda ocupam uma linha estável acima do nome da sala. O texto muda com uma transição de opacidade de 150 ms. | A posição vertical da área de jogo não mudou ao passar do lobby à noite em 320 × 568. |
| Voto diurno | O resumo junto ao botão identifica a seleção e o voto em vigor. A partir de 540 px de altura acompanha a deslocação. Em alturas menores fica no fluxo para deixar espaço aos nomes. | O último candidato é selecionável. A confirmação fica acima da navegação. Mudar um voto não aumenta o número de votantes. |
| Cupido | Um fio dourado com coração liga os dois nomes na revisão privada durante 220 ms. | Voltar à escolha remove a ligação. Foi registada uma animação por partida. |
| Alcateia | Apenas a linha alterada recebe destaque durante 150 ms. O consenso identifica o alvo e as confirmações em falta. | Forçámos uma mudança de alvo após a primeira confirmação. As confirmações voltaram a zero e o painel exigiu novo consenso. |
| Caçador | O selo aparece durante 180 ms no recibo depois da confirmação definitiva. | O selo não existe antes de confirmar. Continua visível sem animação quando o dispositivo pede movimento reduzido. |

## Duas partidas, 20 jogadores e narrador

O ensaio usou 21 sessões de Chromium com toque em 320 × 568, 375 × 667, 390 × 844 e 412 × 915. Cada agente recebeu a sua carta na primeira partida e definiu prioridades próprias. O controlador aplicou as decisões pelos botões da app, sem injetar votos no servidor. As propostas de debate foram simuladas fora da app. A repetição reutilizou os mesmos planos com nova distribuição de cartas e com o espaço entre o resumo e a navegação corrigido. Não foram 20 iPhones físicos nem 20 debates livres em cada ronda.

- Quatro jogadores mantiveram a prioridade pessoal e quatro alternaram entre essa prioridade e o candidato mais proposto.
- Cinco seguiram o mais proposto e três optaram pelo segundo mais proposto, quando disponível.
- Quatro rodaram a prioridade de dia para dia. Em desempate cada jogador escolheu pela sua ordem entre os candidatos possíveis.

| Medida | Sala 351103 | Sala 441065 |
| --- | ---: | ---: |
| Noites | 10 | 9 |
| Votações diurnas, incluindo desempates | 10 | 9 |
| Votações com mais de um alvo | 10 | 9 |
| Votos diurnos | 105 | 101 |
| Seleções da alcateia | 33 | 48 |
| Confirmações da alcateia | 22 | 30 |
| Respostas a poderes | 12 | 14 |
| Registos no histórico | 277 | 290 |

Na primeira partida, oito pessoas receberam votos no dia 1. Hélder recebeu sete e Gabi seis. No dia 8, Tomás e Ana empataram com dois votos cada e o desempate terminou em 3–2. Na décima noite, Sofia escolheu Olga, o Caçador. Olga levou consigo Sofia, o último Lobo. Não houve sobreviventes.

Na segunda partida, o dia 6 terminou com empate entre Sofia e Pedro, primeiro 3–3 e depois 4–4. A mesa não tinha Insígnia. No primeiro escrutínio, Vera recebeu os dois votos restantes. No segundo, só Sofia e Pedro podiam ser escolhidos. O empate persistiu e a aldeia não eliminou ninguém, como prevê a página 28 do livro de regras. Com Insígnia, o portador teria decidido logo no primeiro empate. [Testes para os dois casos](../tests/game.test.js#L294). A alcateia venceu na nona noite com Elsa, Pedro e Sofia vivos.

Os dois históricos terminaram com `complete: true`. Em ambas as partidas, o registo de animações captou as transições, os destaques da alcateia, o fio e o selo. P06 tinha movimento reduzido e não registou nenhuma destas animações. As capturas e os ficheiros `history.json` e `motion.json` ficaram localmente em `output/diverse/` e `output/repeat20/`.

## Repetir os testes de interface

Com Node 24, o build atual e um servidor local descartável, executar os cenários em separado. Definir `CHROME_PATH` se o Chromium não estiver instalado no caminho esperado pelo Playwright.

```sh
npm run build
PORT=3058 DATA_DIR=tmp/mobile-regression npm start
# Noutro terminal
BASE_URL=http://127.0.0.1:3058 node tests/ui/motion-flow.mjs
BASE_URL=http://127.0.0.1:3058 node tests/ui/badge-flow.mjs
BASE_URL=http://127.0.0.1:3058 node tests/ui/roles-flow.mjs
BASE_URL=http://127.0.0.1:3058 node tests/ui/pack-flow.mjs
BASE_URL=http://127.0.0.1:3058 node tests/ui/cupid-flow.mjs
BASE_URL=http://127.0.0.1:3058 node tests/ui/witch-flow.mjs
BASE_URL=http://127.0.0.1:3058 node tests/ui/seer-flow.mjs
BASE_URL=http://127.0.0.1:3058 node tests/ui/seer-offline.mjs
QA_USE_POTIONS=1 BASE_URL=http://127.0.0.1:3058 node tests/ui/motion-flow.mjs
```

O primeiro cenário cria uma sala e oito jogadores pela interface para testar os poderes, o cabeçalho, o consenso e o movimento reduzido. O segundo prepara a mesa por WebSocket e valida a carta, a votação, o desempate e a exportação em Chromium. Estes cenários complementam o CI e o [XCTest de Safari](MOBILE-QA.md).
