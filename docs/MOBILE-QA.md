# Verificação mobile — 7 dezembro 2026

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
