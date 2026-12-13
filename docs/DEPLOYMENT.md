# Deployment no Azure — A Aldeia Adormece

Usa a subscrição Azure existente e partilha o plano Linux B1 `asp-socios-arcum`, no grupo `rg-socios-arcum`, em West Europe. Branch principal: `master`. App: https://aldeia-adormece-dc.azurewebsites.net.

## Estado publicado em 13 de dezembro de 2026

A [app no Azure](https://aldeia-adormece-dc.azurewebsites.net) usa a interface e o servidor do [commit `dff8760`](https://github.com/danielcarvalhopt/aldeia-adormece/commit/dff876007d53ce633b495da709bed7f33d789c88). **Recarregar uma vez os separadores que já estavam abertos** para que o narrador e os jogadores usem a nova versão.

A app recupera a mesa ao regressar ao Safari e substitui ligações bloqueadas na rede anterior. Se um ecrã ativo ficar oito segundos sem atualizações, o cliente verifica se o servidor responde. Após mais quatro segundos sem resposta tenta uma nova ligação. A verificação é privada e não conta como jogada. O [relatório de Wi-Fi e 5G](MOBILE-QA.md#wi-fi-e-5g-no-iphone-físico-em-13-de-dezembro-de-2026) distingue a medição no iPhone físico da validação do servidor publicado.

O [CI 49055667050](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/49055667050) passou os 163 testes e as cinco integrações do pacote em Linux. Repetimos as cinco no ZIP descarregado e comparámos a interface, o servidor e o código partilhado com a versão testada localmente.

- Pacote integral `output/deploy/ci-49055667050/aldeia.zip`, SHA-256 `439c35d7569191ff2656a12e91df0d4af5657db0a4a6b92568e5e6a7c21aa4db`.
- A última escrita nas salas era das 02:17:56 UTC em duas verificações antes da paragem. Esta data não mede ligações abertas. Às 02:20:09 UTC pedimos a paragem apenas desta aplicação. Mantivemos o plano e os dados em `/home/aldeia-data`.
- O Azure concluiu a operação `4e93833f-6bcd-40f4-86b3-04362ad0dfb5` às 02:20:49 UTC com `status: 4` e `complete: true`. O pedido de arranque foi aceite às 02:21:00 UTC. Durante o arranque, o primeiro pedido de saúde recebeu HTTP 503 e sete pedidos excederam o limite de oito segundos. Às 02:22:30 UTC já estavam confirmados o HTTP 200 em `/health` e os três ficheiros públicos.

| Ficheiro | SHA-256 do pacote e da resposta pública |
| --- | --- |
| `index.html` | `7417a9d58bfa7808d96d7e5646cfe4720854b77105ac170ec98b16c2b1f7400e` |
| `assets/index-BG4ux73I.js` | `ff69c2cff19d9d24e8a920fc2393183f2a40ea6f1d8d31275464033285d8fe4b` |
| `assets/index-BvrN5j5S.css` | `9e0e996f2e759cc8ac271617212e2f28fdb07b8756b865df2c6d7553162c63fe` |

**Após o reinício**, retomámos uma sala de teste criada antes da publicação. Tinha os mesmos oito lugares, com a votação aberta e zero votos. Numa sala nova confirmámos que as quatro respostas de verificação só chegaram a quem as pediu. A repetição da entrada manteve um único lugar e um único registo. O narrador e o jogador recuperaram as respetivas sessões.

**Verificação pública.** Em WebKit, as quatro interrupções de entrada deixaram quatro jogadores distintos. As 34 decisões válidas ao longo de duas noites chegaram ao narrador uma única vez, apesar de 11 interrupções e duas ligações silenciosas. Outra partida com oito jogadores chegou ao fim com 75 decisões. Verificámos ainda cinco imagens, o áudio parcial com HTTP 206 e as quatro aplicações do grupo em execução. Ver o [ensaio após a publicação](MOBILE-QA.md#validação-da-reconexão-no-azure-após-a-publicação).

**Reversão.** Os clientes anteriores continuam a funcionar. Não houve migração. Para reverter, confirmar o SHA-256 do ZIP integral do [CI 49051688433](#histórico-da-publicação-integral-cb1a00b-de-13-de-dezembro-de-2026) e seguir a [publicação integral](#publicação-integral-do-servidor-e-interface). Preservar os dados das salas, recarregar os clientes e repetir os testes de saúde e de jogo.

## Histórico da publicação integral cb1a00b de 13 de dezembro de 2026

Publicámos a interface e o servidor do [commit `cb1a00b`](https://github.com/danielcarvalhopt/aldeia-adormece/commit/cb1a00bf780a7060bc8225532282b03585b298a2). A [recuperação de ligação](MOBILE-QA.md#recuperação-de-ligação-em-13-de-dezembro-de-2026) abrange a entrada dos jogadores, a votação da aldeia e da Insígnia, o consenso da alcateia, os poderes e os comandos do narrador. **Recarregar as páginas que já estavam abertas** para ativar a nova lógica.

O [CI 49051688433](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/49051688433) passou os 158 testes e as cinco integrações do ZIP em Linux. Repetimos as cinco no pacote descarregado. Validámos localmente nove percursos da interface, 19 cenários de cartas e testes de interrupção em Chromium, WebKit e Safari no simulador iOS.

- Pacote integral `output/deploy/ci-49051688433/aldeia.zip`, SHA-256 `93fe1d3bcbd14fb1c1856a2b46174af537adcadaa8be4cf5fa3726aafc976ea2`.
- A última escrita nas salas ocorreu às 01:22:39 UTC durante o ensaio anterior. Esta data não mede ligações abertas. Às 01:36:22 UTC iniciámos a paragem apenas desta aplicação. Mantivemos o plano e os dados em `/home/aldeia-data`.
- A operação `79d44622-ab21-40a9-a116-995ddd07b103` terminou às 01:36:48 UTC com `status: 4` e `complete: true`. O pedido de arranque foi aceite às 01:36:56. Durante o arranque, o primeiro pedido de saúde recebeu HTTP 403 e sete pedidos excederam o limite de oito segundos. Às 01:38:27 UTC estavam confirmados o HTTP 200 em `/health` e os três ficheiros públicos.

| Ficheiro | SHA-256 do pacote e da resposta pública |
| --- | --- |
| `index.html` | `4a82e4c7af994bf71ee923dc7bdae8534e8747a3dd1548b4f2ce46b65f895711` |
| `assets/index-gfhqZcaC.js` | `abfae2ee322dba32a06e73bbf0e0d1e34d97f15facb38c8e523c8c7e770e9efe` |
| `assets/index-BvrN5j5S.css` | `9e0e996f2e759cc8ac271617212e2f28fdb07b8756b865df2c6d7553162c63fe` |

**Verificação pública.** Em WebKit, quatro entradas interrompidas deram quatro lugares. Na partida com oito jogadores e 11 cortes, as 34 decisões válidas ficaram registadas sem duplicações. O Safari do simulador passou os percursos de narrador e jogador. Outra partida por WSS chegou ao fim com 75 decisões. Confirmámos cinco imagens de cartas, a música com HTTP 206 e o estado das restantes aplicações do grupo.

**Compatibilidade e reversão.** Os pedidos anteriores continuam válidos. O servidor guarda o resumo SHA-256 da chave privada de entrada e a confirmação mais recente por sessão junto do estado da partida. Não foi necessária migração. Para reverter, verificar o SHA-256 do ZIP integral do [CI 49050282019](#histórico-da-publicação-integral-0a64108-de-13-de-dezembro-de-2026), seguir a [publicação integral](#publicação-integral-do-servidor-e-interface), preservar os dados e recarregar os clientes. Repetir a verificação de saúde e de jogo.

## Histórico da publicação integral 0a64108 de 13 de dezembro de 2026

A [app no Azure](https://aldeia-adormece-dc.azurewebsites.net) usa a interface e o servidor do [commit `0a64108`](https://github.com/danielcarvalhopt/aldeia-adormece/commit/0a641087b7739d26f08ca100f536f7773f4ee095). A correção da [criação de salas no Safari](MOBILE-QA.md#criação-de-salas-no-safari-em-13-de-dezembro-de-2026) recupera pedidos interrompidos. O servidor reconhece a repetição do mesmo pedido mesmo após um reinício. **Recarregar uma vez as páginas abertas antes da atualização** para ativar a recuperação no cliente.

O [CI 49050282019](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/49050282019) passou os 148 testes e as três integrações do ZIP em Linux. Repetimos as três integrações no pacote descarregado. Os nove percursos da interface e os 19 cenários de cartas passaram localmente. Os pedidos de clientes antigos continuam válidos. A nova chave de recuperação é privada e o servidor guarda apenas o seu resumo SHA-256 nas novas salas. Não foi necessária migração.

- Pacote integral `output/deploy/ci-49050282019/aldeia.zip`, SHA-256 `da77173a17c4cd4f7106196f186c6579582285bd543f9bc62a023f9306162252`.
- A última escrita nas salas, às 01:09:24 UTC, coincidiu com o ensaio anterior. Esta data não mede ligações abertas. Às 01:18:29 UTC iniciámos a paragem apenas desta aplicação. Mantivemos os dados em `/home/aldeia-data`.
- O Azure concluiu a operação `1e77be5d-3cae-45a6-b5e2-ab21b0478b5e` às 01:18:55 UTC com `status: 4` e `complete: true`. O pedido de arranque foi aceite às 01:19:03. Durante o arranque houve uma resposta 403, uma falha de ligação e pedidos sem resposta em oito segundos. O Azure confirmou o arranque às 01:20:24. Às 01:20:26, `/health` respondeu HTTP 200 com `{"ok":true}`.

| Ficheiro | SHA-256 do pacote e da resposta pública |
| --- | --- |
| `index.html` | `47ae90fd0de7985704dd068c4990b0f34d90d5a3e204949ea168085ebd5d00b1` |
| `assets/index-LIFbHtI-.js` | `70d6aacfd152913e4cc0cbcb080aa04cfd35ce7a1a4f8e1c260d38a848c50f77` |
| `assets/index-CW8kCCSt.css` | `14e29105c7e5e866c13426a2f3cb0f15bc1a782f7da62ef3341ac7fbe4bdb91d` |

**Verificação pública.** Criámos três salas consecutivas em Safari no simulador iOS. Em WebKit, quatro pedidos com o mesmo nome produziram quatro salas, incluindo três interrupções controladas no cliente. Uma partida com narrador e oito clientes WSS chegou ao fim com 60 decisões. Confirmámos cinco imagens de cartas e um pedido parcial da música com resposta 206. As quatro apps do grupo estavam em execução antes e depois do deployment.

**Reversão.** Se falhar uma operação essencial, repor o ZIP integral do CI `49048708153` após confirmar o SHA-256 da secção seguinte. Seguir o [procedimento de publicação integral](#publicação-integral-do-servidor-e-interface), preservar as salas e repetir os testes de saúde e de jogo. Recarregar os clientes para que usem o protocolo correspondente ao servidor reposto.

## Histórico da interface a9018e8 de 13 de dezembro de 2026

Publicámos a interface [`a9018e8`](https://github.com/danielcarvalhopt/aldeia-adormece/commit/a9018e82eb18f830590e2fda6c941dc0c8c6375a) com o servidor [`2b53342`](#histórico-da-publicação-integral-2b53342-de-13-de-dezembro-de-2026). No telemóvel, as ações do guião do narrador passaram a ficar numa área própria acima dos separadores, mesmo com a barra inferior do Safari expandida.

O [CI 49048708153](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/49048708153) passou os 143 testes e as duas integrações do ZIP em Linux. O pacote arquivado em `output/deploy/ci-49048708153/aldeia.zip` tem SHA-256 `cc2192777be3109c887cadaf8f68d1796a731aea7d74533dd006ce79f2e4f152`. Confirmámos que o servidor, as dependências e o código partilhado no pacote coincidem com os da publicação integral anterior. Publicámos apenas três ficheiros, sem reiniciar a aplicação ou alterar o plano e o armazenamento.

| Ficheiro | Conclusão UTC | Operação Azure | SHA-256 do pacote e da resposta pública |
| --- | --- | --- | --- |
| `assets/index-CFxDZk66.js` | 01:02:01 | `af051db6-0269-4b6e-8bc1-dd7217985621` | `9c42bfe47db8143307e1010052aaa3c098892f0341ea017512a948a433a1eecf` |
| `assets/index-_8x9Oewy.css` | 01:02:26 | `130f92d0-09a0-48a4-993b-c3c4b27adaa8` | `0944378f71f383f99f641071e10fec4648a8e157fac604859563aba58a6acc75` |
| `index.html` | 01:02:44 | `5e1b7968-82f1-421e-ae48-552c543e15d5` | `940ff65b45d1c6e3b1779697d0acb2e770de16776f9c04f7172e8041710ee554` |

As três operações terminaram com `status: 4` e `complete: true`. Confirmámos o JS e o CSS antes de publicar o HTML. Após a publicação, `/health` respondeu HTTP 200 com `{"ok":true}`. As quatro aplicações do grupo continuavam em execução. O [teste do guião](MOBILE-QA.md#guião-no-safari-após-a-correção-de-13-de-dezembro-de-2026) passou na versão pública.

**Reversão da interface.** Confirmámos que o JS e o CSS antigos continuam disponíveis. Antes de reverter, voltar a comparar ambos com os valores da tabela de `2b53342`. Se coincidirem, repor apenas o HTML do CI `49047216371` com o [comando de publicação estática](#atualizar-apenas-a-interface-sem-reiniciar). Se algum faltar ou diferir, repor primeiro os dois ficheiros desse mesmo pacote. Verificar os três ficheiros, a saúde da app e o guião após a reversão.

## Histórico da publicação integral 2b53342 de 13 de dezembro de 2026

Publicámos a interface e o servidor do [commit `2b53342`](https://github.com/danielcarvalhopt/aldeia-adormece/commit/2b53342b5833426f1ab3426007f03f780403605c) da `master`. Esta publicação incluiu o guião e os controlos de votação, as animações e mensagens privadas das cartas, o consenso da alcateia e a correção da segunda vítima do Lobo Vermelho. A [galeria de vídeos](UI-MOTION-QA.md) fica no repositório, fora do pacote de produção.

O [CI 49047216371](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/49047216371) passou os 143 testes e as duas integrações do ZIP em Linux. Repetimos as duas integrações no pacote descarregado. A interface, o servidor e o código de `ws` coincidiram com os do ensaio local. Só diferiram metadados de instalação em `node_modules/ws/package.json`. A versão de `ws` era 8.23.1 em ambos. Publicámos o ZIP do CI sem alterações.

- Pacote arquivado em `output/deploy/ci-49047216371/aldeia.zip`, SHA-256 `e01eae46e98f742f0c7ec955420557e300293be9d5a8ec06e687bb92556d710a`.
- Operação Azure `313c079a-0de6-4d5d-9d3d-01da18809267`, concluída às 00:45:43 UTC com `status: 4` e `complete: true`.
- A última escrita em `rooms.json` antes da publicação foi às 21:44:02 UTC de 12 de dezembro. Verificámos apenas a data, que serve de indicador de atividade e não permite contar ligações abertas. Parámos apenas a app às 00:45 UTC e voltámos a iniciá-la após a instalação. Os dados mantiveram-se em `/home/aldeia-data`, sem migração.

| Ficheiro | SHA-256 do pacote e da resposta pública |
| --- | --- |
| `index.html` | `73397cb396f6cc33039880a29dd8ab0c1782543c0845e30332eb037ac85cb7c8` |
| `assets/index-C8OIeL_6.js` | `e782210617bff03bbc854d08f3ca4bf8d07aa95c3722f53d6dba41a6f9ef7bd8` |
| `assets/index-Zo49ezDJ.css` | `7f048487e34ce8e3da8cc0ffde8e2829235567ba6e34de3235d74f31321b2b2a` |

### Verificação da publicação

O Azure confirmou o arranque às 00:47:01 UTC. Durante o arranque houve uma resposta 503 e pedidos que excederam o limite de oito segundos. Às 00:47:02 UTC, `/health` respondeu HTTP 200 com `{"ok":true}`. Repetimos a sondagem e confirmámos os três ficheiros da tabela. As outras três aplicações estavam em execução antes e depois da publicação.

- Uma sala de teste com narrador e oito clientes WSS chegou ao final com 77 decisões. Verificámos consenso, eleição da Insígnia, desempate, limpeza do temporizador, exportação do histórico e ausência do histórico privado nas respostas aos jogadores.
- Cinco imagens de cartas coincidiram com os originais. A música respondeu a um pedido parcial com HTTP 206 e os primeiros 128 bytes corretos.
- O [ensaio no Safari](MOBILE-QA.md#safari-no-azure-em-13-de-dezembro-de-2026) cobriu a criação da sala, as notas privadas, a entrada como jogador e a consulta de cartas, incluindo os teclados de texto e numérico. No iPhone 18 Pro simulado, o narrador acompanhou a alcateia, a Vidente e a votação. Noutra sala, um jogador confirmou o consenso, revelou a carta de Lobeco e mudou o voto. As três execuções em Safari produziram 30 capturas. Dois percursos adicionais em WebKit passaram com as poções da Bruxa, o Caçador e o empate repetido.

### Reversão desta publicação

Se a aplicação não arrancar ou falhar uma operação essencial, confirmar o estado e os logs, guardar o diagnóstico e repor o **pacote integral anterior**. A interface e a lógica do servidor mudaram em conjunto. O ZIP anterior de `9c621e1` foi verificado antes da publicação. A partir da raiz do projeto, validar a cópia arquivada e seguir os passos da publicação integral com esta pasta.

```sh
CI_DIR=output/deploy/ci-49029306905
echo "8c3e7631ae15b53960845360a7ab9b886b0b7abb7e89d1d2636160462d9af0c5  $CI_DIR/aldeia.zip" | shasum -a 256 -c -
```

Não prosseguir se a verificação falhar. Preservar os dados das salas e repetir as verificações de saúde, recursos e jogo com os valores da versão anterior.

## Histórico da publicação integral de 12 de dezembro de 2026

A interface e o servidor correspondem ao commit `9c621e10863676fa120c770b9f71259f23268f26`. O [CI 49029306905](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/49029306905) passou os 96 testes e as duas integrações do pacote. A publicação integral incluiu a regra das poções. Não houve migração do armazenamento. O ZIP do CI coincidiu com os diretórios locais `server` e `dist` usados nas [15 partidas](UI-WITCH-QA.md).

Antes da paragem verificámos a data de modificação de `rooms.json` sem ler o conteúdo. Não houve escrita nos dez minutos anteriores. É um indicador de atividade e não uma contagem de sessões. Parámos e voltámos a arrancar apenas a app. O plano partilhado manteve-se em execução.

- Operação Azure `e69bde26-5508-4486-bbf3-53355066be7a`, terminada em 2026-12-12T21:41:13 UTC com `status: 4` e `complete: true`.
- Artefacto local `output/deploy/ci-49029306905/aldeia.zip`, SHA-256 `8c3e7631ae15b53960845360a7ab9b886b0b7abb7e89d1d2636160462d9af0c5`.

| Ficheiro | SHA-256 do CI e da resposta pública |
| --- | --- |
| `index.html` | `fe4d9f0fa08307f7ac033ecb2d6036a3c89b201ac6d50ff112707f102564f145` |
| `assets/index-BtEElzyX.js` | `9b4f84f9bedfaa13c5f3dfa7c280678dee16d9252e28d455d4f6542a08bf4d4e` |
| `assets/index-3hUOx7C1.css` | `27e9fd67749c735046e1cb3594735beb27915fd57ea45a33cbdc757f019748ce` |

Durante o arranque, `/health` devolveu inicialmente HTTP 503 e houve pedidos sem resposta dentro do prazo. O Azure confirmou o arranque às 21:43:02 UTC, após cerca de 61 s de verificação do contentor. Dois pedidos de saúde confirmaram HTTP 200 após o arranque. Uma partida pública por WSS com oito jogadores chegou ao fim com 75 decisões e exportação do histórico. Dois ensaios adicionais pela interface confirmaram as duas poções com alvos distintos e o empate repetido. O [Safari com teclado](MOBILE-QA.md#versão-9c621e1-no-azure) passou em 38,903 s.

Para reverter esta versão, usar o ZIP integral do CI 49027030379 com o SHA-256 da secção seguinte. Seguir o procedimento de paragem, publicação e arranque descrito abaixo. Repor apenas o HTML não reverte a regra do servidor.

## Histórico da interface 302e1fe de 12 de dezembro de 2026

| Componente | Commit em produção | Validação |
| --- | --- | --- |
| Interface | `302e1fee3857335e96c6e61d3e5c0671ba569d9b` | [CI 49027030379](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/49027030379) |
| Servidor | `e9ee8e063ac603316f4ab2f70a6541e47141c419` | [CI 48453510598](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/48453510598) |

A publicação estática manteve o servidor e o plano em execução. Os 94 testes e as duas integrações contra o ZIP passaram no CI. O diretório `dist` coincidiu com o das [15 partidas locais](UI-15-GAMES-QA.md). O pacote `output/deploy/ci-49027030379/aldeia.zip` tem SHA-256 `b0655be9fddcc63ae46336eee28c152ac7c42dd641d862a07335cccc2b9a2c1d`.

| Ficheiro | Operação Azure | SHA-256 público e do CI |
| --- | --- | --- |
| `assets/index-HAOwY4C6.js` | `5de5518d-806e-408a-82ab-929974110de4` | `2f682d7464bdea65d059152ecd5e8d9b99a9456f729882502ee5ba23867fbf5d` |
| `assets/index-DZ-GzpzA.css` | `05dcc4d3-bcaa-4538-b5f8-3be9dbab91dd` | `3fda9214ffc2b19289d75eb196710a129eab0b777fac5827127f1abcd384ccd1` |
| `index.html` | `b79f417c-30c6-46ff-8ce3-9e134050c0f0` | `1af7550c48b8cfbdbc62d49228abfa88c31a69c72e2b6bd16cf5633cb4a96de7` |

As três operações terminaram com `status: 4` e `complete: true`. O HTML foi enviado por último às 21:18:59 UTC. A raiz e os dois recursos públicos coincidiram com o CI. O endpoint `/health` respondeu HTTP 200. A partida pública WSS de oito jogadores terminou com 75 decisões e exportação final. O [teste Safari com teclado](MOBILE-QA.md#interface-302e1fe-no-azure) passou em 39,116 s.

Para reverter só a interface, confirmar que os dois recursos da versão `c29b713` continuam acessíveis com os valores da tabela seguinte e repor o HTML do CI 49024330417 sem reiniciar. Recarregar a página após a alteração.

## Histórico da interface c29b713 de 12 de dezembro de 2026

Versão anterior [CI 49024330417](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/49024330417).

A publicação foi estática, sem reinício e sem alteração do servidor, protocolo, armazenamento ou plano. Os 91 testes Node e as duas integrações do ZIP passaram em Linux. O diretório `dist` do CI era idêntico ao da versão candidata local. Ver [testes e decisões dos 20 agentes](UI-MOTION-QA.md).

| Ficheiro | Operação Azure | SHA-256 público e do CI |
| --- | --- | --- |
| `assets/index-VNKHOOLZ.js` | `89a81a96-2f77-46a8-9223-c39d3f291bb6` | `f314cf814b102ac1b2c143a139d40f301a15814692bc5c05993725befa7fd494` |
| `assets/index-DXPleBWV.css` | `66064be3-855e-4a1e-8a8c-fa1418586226` | `605fc865e93b197582c86f69d4e339e34f03e6632c1082a34b9f96286510c1b9` |
| `index.html` | `fbb870bd-a871-4ea9-97c9-abb90ed76abd` | `1577f055edb119c6a130c4157397e4bb714e581c49a241d53b819ce951f0a543` |

As três operações terminaram com `status: 4` e `complete: true`. O HTML foi publicado por último às 20:49:45 UTC. O ZIP de origem está em `output/deploy/ci-49024330417/aldeia.zip`, com SHA-256 `d5be178d0e66cc009ccf96e3d01abf27002ab7bf001cf177d921a650efced3c6`. A mesma pasta contém as respostas de publicação, os ficheiros públicos e o resultado WSS.

Depois da publicação, `/health` respondeu HTTP 200. A sala descartável 612714 terminou uma partida WSS de oito jogadores com 75 decisões, incluindo eleição, desempate, privacidade das projeções e exportação final. O [XCTest em Safari](MOBILE-QA.md#interface-c29b713-no-azure) passou em 36,102 s com o teclado aberto nos dois perfis. Recarregar a página para usar a nova interface.

Para reverter só esta alteração, verificar os recursos da versão anterior e repor o HTML do CI 48453510598. O SHA-256 do HTML anterior é `3816bb5cce226b544f8842dc5ecba6c382823010498a7ace957d56629751b032`.

## Histórico da publicação integral de 10 de dezembro de 2026

| Componente | Versão | Validação |
| --- | --- | --- |
| Servidor e interface | `e9ee8e063ac603316f4ab2f70a6541e47141c419` | [CI: 91 testes e duas integrações contra o ZIP](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/48453510598) |

Deployment integral Azure `c90279e6-7f63-466c-8c3d-7aa5f2c27ed2`, concluído com `status: 4` e `complete: true` em **10 de dezembro, às 02:21:20 UTC**. SHA-256 do ZIP validado:
`a62309619b889e1437fb51e5bf6ee335857fad3c9057a95a24a0f0642d2f5167`.

Foi parada apenas esta app, instalado o ZIP do CI e retomado o serviço. A sondagem de aquecimento do contentor demorou cerca de 52 segundos e passou às **02:23:35 UTC**. As três outras apps do grupo mantiveram o estado `Running` nas verificações antes e depois. O runtime Azure reportou Node 24.22.3; o CI usa 24.21.0.

Validação depois da publicação:

- `/health`: HTTP 200, `{"ok":true}`.
- HTML, JavaScript e CSS públicos idênticos por SHA-256 aos ficheiros do artefacto.
- Sala descartável **908384**, narrador e oito clientes WSS: partida completa, eleição digital, desempate privado, resultado final e exportação com 58 decisões. Histórico privado do narrador ausente nas projeções dos jogadores. Confirmada limpeza do temporizador ao abrir a votação.
- Antes da publicação, [25 agentes completaram uma partida pela interface mobile](UI-25-AGENTS-QA.md): cinco noites, 101 votos diurnos e 217 decisões, com validação das correções e recuperação das 26 sessões.
- Em 12 de dezembro de 2026, o Safari no simulador iPhone 17e passou duas execuções do XCTest sobre a app publicada. A ativação do teclado de software resolveu o bloqueio de 10 de dezembro. Ver [procedimento e limites](MOBILE-QA.md#teclado-de-software-no-device-hub) e [ensaio com 20 jogadores](UI-20-AGENTS-QA.md). As correções desse ensaio entraram na atualização de 12 de dezembro.

Esta versão corrige avisos e confirmações mobile, leitura das eliminações, seleção dos votos, temporizador entre fases e explicação do objetivo dos Apaixonados no resultado. Inclui alterações no servidor e interface: **recarregar as páginas já abertas**. Os dados mantêm-se fora de `wwwroot`, em `/home/aldeia-data`.

Evidência local do deployment em `output/deploy/ci-48453510598/`: ZIP, resultado Azure, logs de arranque, comparação de hashes e resultado WSS. Logs Azure não são publicados no Git, pois podem conter informação operacional privada. Commits posteriores só de documentação não alteram a versão em execução.

Versão anterior para recuperação: `f3f95c16340ccf4924d52f595f5b20cde965e1f5`, deployment `ab4cab44-c884-49df-ad3e-0e2809a98daa`, [CI 47834725208](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/47834725208), ZIP SHA-256 `b0b006c4756623aa2401fc2b838039e8f7aed138b6f6b91cb1e55a7ab8e1792f` (7 de dezembro).

Backups externos, limpeza automática de salas e capacidade sob carga prolongada continuam por configurar/validar.

## Arquitetura

```mermaid
flowchart TB
  J[Telemóveis dos jogadores] <-->|HTTPS e WSS| APP
  N[Ecrã do narrador] <-->|HTTPS e WSS| APP
  subgraph Azure[Azure App Service — plano existente]
    APP["App separada: aldeia-adormece-dc<br/>Node 24 · React · WebSocket /ws"]
    OTHER[Outras apps existentes]
    APP <--> DATA[("Dados privados da app<br/>/home/aldeia-data/rooms.json")]
  end
  GH[GitHub · master] --> CI[Instalar · compilar · testar · empacotar]
  CI --> ZIP[Pacote azure-app]
  ZIP -->|Publicação manual fora de partidas| APP
```

As apps partilham CPU e memória do plano. A aplicação tem o seu próprio diretório persistente; os dados ficam fora de `/home/site/wwwroot`, que é substituído na publicação. O template referencia o plano existente e não altera as outras apps nem cria um novo plano pago. Consumos adicionais e eventual aumento de capacidade continuam sujeitos à faturação Azure.

**Uma única instância e um único processo Node.** Não ativar autoscaling, múltiplos workers ou slots concorrentes sobre os mesmos dados. O estado vive em memória e cada alteração grava o snapshot completo. A capacidade real depende das outras apps no plano; 25 entradas concorrentes no teste local não constituem um benchmark do Azure.

## Preparação incluída

- Runtime Node 24, versão de teste em `.node-version`; Azure usa `NODE|24-lts` e gere os patches.
- CI em `.github/workflows/ci.yml`: instalação limpa, build, testes e ZIP de publicação.
- `infra/azure.bicep` e `infra/azure.bicepparam`: app Linux, HTTPS, TLS 1.2 mínimo, Always On, health check e armazenamento persistente.
- Convites e validação de origem usam `WEBSITE_HOSTNAME`, fornecido pelo Azure; um domínio próprio pode substituir a origem com `PUBLIC_URL=https://...`.
- Ações serializadas e confirmadas apenas depois da escrita e rename do snapshot. Falhas deixam memória e snapshot anterior intactos.
- Arranque recusa dados corrompidos; primeiro arranque sem ficheiro é permitido. `/health` responde 503 após falha de gravação e recupera após uma gravação bem-sucedida; não é uma monitorização contínua do disco.
- Heartbeat WebSocket a cada 30 segundos. SIGTERM/SIGINT deixam terminar ações aceites, fecham ligações com código 1001 e têm limite de 20 segundos.

## Validação local

Usar Node da `.node-version`:

```sh
npm ci --include=dev
npm --ignore-scripts=false run build
npm --ignore-scripts=false test
npm --ignore-scripts=false run package:azure
bash scripts/test-azure-package.sh
```

O ZIP `output/deploy/aldeia.zip` inclui `dist`, servidor, dados das cartas usados pelo servidor, manifests de dependências e créditos. O manifest do pacote conserva apenas o script de arranque e a dependência de runtime `ws`, cujo JavaScript portátil vai incluído no ZIP. Exclui sessões locais, `.env`, vídeos de apresentação e dependências de compilação. O Azure recebe um pacote pronto (`SCM_DO_BUILD_DURING_DEPLOYMENT=false`), sem instalação npm no servidor. O teste do ZIP arranca exclusivamente com estes ficheiros e dependências.

Os testes abrangem o jogo completo, privacidade, poderes, consenso, reconexão, reinício, gravação confirmada em disco, 25 entradas concorrentes, erro de escrita e recuperação, dados corrompidos, origem pública e encerramento. O CI também tem de passar em Linux antes da publicação. Quando houver alterações à ligação, executar também os [testes de interrupção](MOBILE-QA.md#repetir-os-testes-de-interrupção).

## Publicação manual

O CI valida e empacota, mas não publica. Usar um commit com CI concluído com
sucesso e confirmar a subscrição com `az account show`. Os comandos seguintes
referem-se apenas à app `aldeia-adormece-dc`, no grupo `rg-socios-arcum`.

### Obter o pacote validado

Com GitHub CLI autenticado no repositório, descarregar o artefacto do run
pretendido (o exemplo usa a versão mais recente da interface):

```sh
CI_RUN=49055667050
CI_DIR="output/deploy/ci-$CI_RUN"
gh run view "$CI_RUN" --json headSha,status,conclusion
gh run download "$CI_RUN" --name azure-app --dir "$CI_DIR"
unzip -oq "$CI_DIR/aldeia.zip" 'dist/*' -d "$CI_DIR"
```

Confirmar `conclusion: success` e o SHA pretendido antes de continuar. Os
artefactos do CI são retidos por **7 dias**. Arquivar o ZIP e o respetivo SHA-256
para recuperação; se tiver expirado, reconstruir o commit pretendido com a
versão Node indicada e repetir a validação do pacote.

### Atualizar apenas a interface, sem reiniciar

Usar este caminho apenas para alterações compatíveis com o servidor em
execução. Alterações do protocolo WebSocket, das regras no servidor ou de
outros ficheiros de runtime exigem a publicação integral. Clientes já abertos
mantêm o JavaScript anterior até recarregarem.

Para o build atual (um bundle JavaScript e um CSS), publicar ambos antes do
HTML. Executar na mesma shell dos comandos de download:

```sh
set -e
for asset in "$CI_DIR"/dist/assets/*.js "$CI_DIR"/dist/assets/*.css; do
  az webapp deploy -g rg-socios-arcum -n aldeia-adormece-dc \
    --src-path "$asset" --type static \
    --target-path "/home/site/wwwroot/dist/assets/$(basename "$asset")" \
    --restart false --enable-kudu-warmup false --track-status false
done
# Só depois do sucesso de todos os assets:
az webapp deploy -g rg-socios-arcum -n aldeia-adormece-dc \
  --src-path "$CI_DIR/dist/index.html" --type static \
  --target-path /home/site/wwwroot/dist/index.html \
  --restart false --enable-kudu-warmup false --track-status false
```

Se houver novas imagens, fontes ou outros recursos, publicar também esses
ficheiros antes do HTML. Conservar os assets anteriores para os clientes que
já têm a app aberta. Não usar `--clean true` numa atualização só da interface.

### Publicação integral do servidor e interface

A infraestrutura já existe. Para uma alteração intencional à configuração,
rever primeiro o Bicep; não é necessário reaplicá-lo em cada publicação:

```sh
az deployment group what-if --resource-group rg-socios-arcum \
  --template-file infra/azure.bicep --parameters infra/azure.bicepparam
# Apenas se se pretender aplicar a configuração revista:
az deployment group create --resource-group rg-socios-arcum \
  --template-file infra/azure.bicep --parameters infra/azure.bicepparam
```

Antes de parar, confirmar o pacote de recuperação e verificar se há partidas em curso. A data da última escrita no ficheiro das salas ajuda a identificar atividade recente. Não é preciso descarregar o ficheiro nem expor os tokens. Se houver atividade, adiar a interrupção até que a mesa termine.

Numa janela sem partidas, publicar o ZIP validado. Parar explicitamente esta
app evita dois processos escritores durante a substituição da versão:

```sh
set -e
az webapp stop --resource-group rg-socios-arcum --name aldeia-adormece-dc
az webapp deploy --resource-group rg-socios-arcum --name aldeia-adormece-dc \
  --src-path "$CI_DIR/aldeia.zip" --type zip --clean true --restart false \
  --enable-kudu-warmup false --track-status false \
  --output json > "$CI_DIR/zip.deploy.json"
node -e 'const d = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))
  if (d.status !== 4 || !d.complete || d.site_name !== "aldeia-adormece-dc") process.exit(1)
  console.log(d.id, d.end_time)' "$CI_DIR/zip.deploy.json"
az webapp start --resource-group rg-socios-arcum --name aldeia-adormece-dc
```

O ZIP gerado localmente após validação fica em `output/deploy/aldeia.zip` e pode
substituir o caminho do artefacto acima. O Azure recebe as dependências já
incluídas; não deve executar instalação/build no servidor.

Confirmar o resultado com `az webapp log deployment list -g rg-socios-arcum -n aldeia-adormece-dc`:
`status: 4` e `complete: true` indicam sucesso. Um timeout do comando não
significa que a operação no Azure tenha parado; verificar os logs antes de
repetir ou arrancar. Se falhar, investigar a publicação e repor o ZIP anterior
antes de arrancar. Nunca parar nem reiniciar o plano partilhado ou as outras apps.

### Verificar após cada publicação

```sh
curl --fail --silent --show-error --retry 12 --retry-all-errors --retry-delay 4 --max-time 10 \
  https://aldeia-adormece-dc.azurewebsites.net/health
curl --fail --silent --show-error https://aldeia-adormece-dc.azurewebsites.net/ \
  -o "$CI_DIR/published-index.html"
shasum -a 256 "$CI_DIR/dist/index.html" "$CI_DIR/published-index.html"
```

Comparar também os SHA-256 dos JS/CSS referenciados pelo HTML com os do artefacto.
Abrir uma sessão nova, criar uma sala e entrar como jogador; verificar WSS,
notas e navegação. Para alterações mobile, repetir os [testes Safari com teclado](MOBILE-QA.md).
Registar nesta página a versão publicada, o CI utilizado e os resultados.

## Verificações no Azure antes de abrir o piloto

1. `/health` responde 200; página, cartas, créditos e música carregam, incluindo HTTP Range.
2. Narrador e jogadores ligam por WSS em Wi-Fi e dados móveis; convites usam o hostname HTTPS real.
3. Uma partida com Cupido, Caçador e consenso da alcateia; retoma após suspensão do telemóvel.
4. Reiniciar apenas esta app e recuperar sala e escolhas confirmadas.
5. Observar memória/CPU do plano durante o teste e impacto nas outras aplicações.
6. Definir retenção de salas e backups antes de uso público prolongado. Ainda não há limpeza automática nem backup externo configurado. O armazenamento persistente protege de reinícios, não substitui backups.

## Recuperação

Manter o ZIP e SHA de cada versão publicada, incluindo a interface anterior.
Para reverter só a interface, confirmar que os assets anteriores ainda existem
(ou voltar a enviá-los) e publicar o `dist/index.html` anterior por último, sem
reiniciar. Para reverter o servidor, parar esta app, publicar o ZIP anterior
compatível com os dados e voltar a arrancar. Não restaurar dados automaticamente
ao reverter código.

Antes de uma alteração de formato, parar a app e guardar uma cópia privada de `/home/aldeia-data/rooms.json` fora do serviço. O ficheiro contém tokens e identidades: nunca o publicar como artefacto de CI. Ensaiar a restauração numa pasta isolada, primeiro localmente, e depois no alojamento numa janela sem partidas. Backups Azure e respetiva retenção precisam de configuração explícita.

## Referências

- [App Service Linux](https://learn.microsoft.com/en-us/troubleshoot/azure/app-service/faqs-app-service-linux)
- [Armazenamento e sistema de ficheiros](https://learn.microsoft.com/en-us/azure/app-service/operating-system-functionality)
- [Boas práticas de deployment](https://learn.microsoft.com/en-us/azure/app-service/deploy-best-practices)
