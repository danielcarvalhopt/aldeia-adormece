# Estado atual e próximas tarefas

Atualizado em **8 de dezembro de 2026** (Europe/Lisbon).

## Ponto de retoma

O utilizador escolheu **ataque cruzado** para anunciar eliminações. Aprovou a versão mais rápida, surreal e sangrenta e pediu depois para substituir apenas as garras. O pedido mais recente é usar **garras de lobisomem tão realistas quanto possível**. Esse novo asset ainda não foi produzido nem integrado.

Manter os dois golpes em cerca de **0,4 segundos**, os rasgões em X, os salpicos, o sangue a escorrer e a carta em vermelho e preto. A alteração seguinte deve incidir no desenho das garras: pelo, articulações, tendões e unhas curvas de queratina com anatomia e textura convincentes. A versão demoníaca existente é uma referência intermédia, não a solução final para o pedido de realismo.

## Repositório e publicação

- Repositório: https://github.com/danielcarvalhopt/aldeia-adormece
- Branch: `codex/elimination-and-round-feedback`.
- Implementação base: commit `6cc9ff9` — `Improve elimination announcements, phase feedback and replay`.
- [PR #1](https://github.com/danielcarvalhopt/aldeia-adormece/pull/1): aberto em rascunho. A verificação `Validate / test` da implementação base passou, confirmado nesta sessão.
- Este checkpoint acrescenta documentação e prévias; não altera o comportamento da aplicação.
- As alterações desta branch **não foram publicadas no site Azure**. Não foi feito merge do PR.
- O commit deste checkpoint é local; não inclui um novo push. O PR remoto continua com a implementação base até enviar este commit.

## Já implementado na aplicação

1. **Anúncio de eliminações:** cartas públicas com garra animada, sangue e tons vermelho/preto, botão para repetir e alternativa com movimento reduzido. A carta pessoal fica também marcada após a morte. O anúncio usa apenas nomes de mortes já reveladas na ronda, sem acrescentar causas ou papéis privados.
2. **Mensagens de fase:** distingue amanhecer, votação, desempate, resolução do veredicto, noite e final. Corrige o anúncio incorreto de amanhecer após a votação e a gestão do temporizador do aviso.
3. **Final da partida:** explica «Sem vencedores» e apresenta cronologicamente as eliminações da última ronda, incluindo consequências como o disparo do Caçador. Causas e autores só são acrescentados a esse resumo depois de terminar a partida.
4. **Jogar outra vez:** mantém modo, personagens escolhidas e participantes, limpando identidades e dados da partida anterior. O narrador pode alterar as opções antes de redistribuir cartas.

Ficheiros principais: `src/Elimination.jsx`, `src/GameMotion.jsx`, `src/phase-presentation.js`, `src/main.jsx`, `src/styles.css` e `server/game.js`. Regressões em `tests/game.test.js` e `tests/phase-presentation.test.js`.

**A aplicação ainda usa a primeira garra SVG/CSS.** As prévias seguintes são experiências independentes em Canvas; ainda não substituem `ClawEffect` no jogo.

## Prévias preservadas

As versões para abrir no browser estão em `docs/previas/garras/`. Os fragmentos editáveis originais estão na subpasta `fontes/`. As páginas completas incluem o invólucro de apresentação; não são componentes de produção. Não editar apenas a cópia completa e esquecer a fonte.

| Prévia | Estado e finalidade |
| --- | --- |
| [Cinco garras](previas/garras/cinco-garras.html) | Comparação inicial: golpe diagonal, ataque cruzado, arrasto lento, salto da sombra e três rasgões. O utilizador escolheu ataque cruzado. |
| [Ataque cruzado visceral](previas/garras/ataque-cruzado-visceral.html) | Ritmo e efeitos aprovados: dois golpes rápidos, rasgões irregulares, salpicos e sangue fora da carta. Inclui reprodução normal e câmara lenta. |
| [Ataque cruzado demoníaco](previas/garras/ataque-cruzado-demoniaco.html) | Última prévia criada. Apenas a função `blade` mudou: garras recurvadas, espinhos e bordas serrilhadas. Tempos, sangue, carta e controlos preservados. Foi depois pedido maior realismo de lobisomem. |

Para consultar, abrir uma página completa diretamente no browser ou servir a pasta do repositório localmente:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Depois abrir `http://localhost:8080/docs/previas/garras/ataque-cruzado-demoniaco.html`. Os ficheiros em `fontes/` são fragmentos destinados à apresentação na conversa e não páginas autónomas.

O [relatório da segunda partida e feedback dos agentes](feedback/segunda-partida-agentes.md) também foi guardado no repositório. O feedback dos jogadores foi conceptual, baseado em estados narrados; não representa um estudo com utilizadores humanos em telemóveis.

## Validação já realizada

- **93 testes aprovados** para a implementação base, com Node 24.
- Build de produção concluído.
- **2 testes de integração do pacote Azure aprovados**.
- CI do PR com resultado `SUCCESS`.
- Primeira animação e mensagens após votação observadas no Chrome em desktop.
- As cinco alternativas foram reproduzidas na prévia; o controlo de escolha foi verificado.
- A prévia visceral foi observada no browser, incluindo o resultado com sangue e rasgões.
- Na revisão demoníaca, a sintaxe JavaScript foi validada e confirmou-se que só a função de desenho das garras mudou. A página foi aberta; a inspeção visual da reprodução não ficou concluída devido a uma mudança de interação no browser.
- As animações novas **ainda não foram revistas visualmente em telemóvel** nem testadas dentro de uma partida completa.

Os resultados acima pertencem ao trabalho anterior. Este checkpoint é de preservação e documentação; não afirma uma nova execução integral dos testes.

## Próximas tarefas

- [ ] Produzir um asset de garras de lobisomem realistas, idealmente com fundo transparente, contorno limpo do pelo, iluminação coerente e unhas curvas naturais. Evitar o aspeto de lâminas ou armadura demoníaca das versões anteriores.
- [ ] Substituir apenas as garras na prévia aprovada e conferir a leitura visual à velocidade normal e em câmara lenta. Preservar o ataque cruzado e os efeitos aprovados.
- [ ] Integrar o resultado em `ClawEffect` / anúncio de eliminação e carta pessoal. Guardar os assets definitivos no repositório, não apenas na pasta da conversa.
- [ ] Preservar o botão de repetição, movimento reduzido, privacidade das cartas e anúncios apenas depois da revelação pública. Cancelar animações ao desmontar componentes e evitar que atualizações de estado reiniciem a animação sem motivo.
- [ ] Validar desempenho e disposição em telemóvel e desktop, incluindo múltiplas eliminações, nomes longos, reconexão e mudança de ronda.
- [ ] Verificar numa partida local o amanhecer, uma eliminação por votação, uma morte encadeada pelo Caçador, o final sem vencedores e a repetição com a mesma configuração.
- [ ] Executar os testes, build e validação do pacote depois da integração; atualizar o PR com a implementação final e evidências reais da validação.
- [ ] Enviar o checkpoint local para a branch remota quando solicitado; rever o PR e tratar a publicação no Azure como uma etapa posterior. Nenhuma publicação foi feita neste trabalho.

### Dependência para o asset realista

Na última tentativa, não estava disponível uma ferramenta integrada de geração de imagens neste chat. A alternativa pela API foi mencionada, mas **não foi autorizada nem utilizada**. Não foi criada uma imagem fotorrealista e não houve custos de geração por API neste trabalho.

Retomar verificando primeiro as ferramentas disponíveis na sessão; não assumir que continuam iguais. A falta dessa ferramenta não demonstra que o utilizador esteja desligado da conta ou sem subscrição. Não pedir credenciais no chat nem usar uma API paga sem autorização.

## Comandos de validação após alterações de código

Usar Node 24, conforme `.node-version` e `package.json`:

```sh
npm ci --include=dev
npm --ignore-scripts=false run build
npm --ignore-scripts=false test
npm --ignore-scripts=false run package:azure
bash scripts/test-azure-package.sh
```

As prévias em `docs/` não são incluídas no bundle de produção do Vite. Consultar também [DEPLOYMENT.md](DEPLOYMENT.md) antes de qualquer publicação.
