# Deployment no Azure — A Aldeia Adormece

Decisão: usar a subscrição Azure existente e partilhar o plano Linux B1 `asp-socios-arcum`, no grupo `rg-socios-arcum`, em West Europe. Branch principal: `master`. Publicada em 7 de dezembro de 2026: https://aldeia-adormece-dc.azurewebsites.net.

## Estado publicado — 7 de dezembro de 2026

| Componente | Versão | Validação |
| --- | --- | --- |
| Servidor (deployment integral inicial) | `a185ce4517c4100a9fc5f08012f651b86926e740` | [CI e pacote inicial](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/47733502962) |
| Interface atual (inclui mobile e Safari/teclado) | `547e9e2be5a5fc3b5ecf299464928138b8651fe6` | [CI: 78 testes e integração sobre o ZIP](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/47815373632) |

A interface foi publicada por atualizações estáticas: JavaScript, CSS e, no fim,
`dist/index.html`, com `--restart false`. O servidor manteve a versão inicial e
as ligações existentes. HTML/JS/CSS públicos coincidiram por SHA-256 com o
artefacto do CI e `/health` respondeu 200. Commits posteriores apenas de
documentação não alteram a versão em execução.

A revisão publicada percorreu narrador e oito jogadores, poderes do Cupido e
Caçador, consenso da alcateia, votação e vitória. Depois das correções Safari,
o cenário XCTest de formulários e teclado passou localmente e contra o Azure,
no simulador iPhone 17e. [Percursos, resultados e limites da revisão mobile](MOBILE-QA.md).

O deployment integral inicial também validou reconexão e recuperação de sala e
notas após reinício. O seu identificador Azure é
`31cf6892-fae9-4e5c-8caf-e004882b912b`; SHA-256 do ZIP inicial:
`1d11be102f86bd32e69a31816f2db3234d57e8a174952668212e5fe57292de21`.
A interface intermédia `6286c60` foi substituída pela versão atual indicada acima.

As outras apps do plano permaneceram em execução nas verificações realizadas.
A capacidade sob carga prolongada, os backups externos e a limpeza automática
de salas continuam por validar/configurar.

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

Os testes abrangem o jogo completo, privacidade, poderes, consenso, reconexão, reinício, gravação confirmada em disco, 25 entradas concorrentes, erro de escrita e recuperação, dados corrompidos, origem pública e encerramento. O CI também tem de passar em Linux antes da publicação.

## Publicação manual

O CI valida e empacota, mas não publica. Usar um commit com CI concluído com
sucesso e confirmar a subscrição com `az account show`. Os comandos seguintes
referem-se apenas à app `aldeia-adormece-dc`, no grupo `rg-socios-arcum`.

### Obter o pacote validado

Com GitHub CLI autenticado no repositório, descarregar o artefacto do run
pretendido (o exemplo é a interface atualmente publicada):

```sh
CI_RUN=47815373632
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

Numa janela sem partidas, publicar o ZIP validado. Parar explicitamente esta
app evita dois processos escritores durante a substituição da versão:

```sh
set -e
az webapp stop --resource-group rg-socios-arcum --name aldeia-adormece-dc
az webapp deploy --resource-group rg-socios-arcum --name aldeia-adormece-dc \
  --src-path "$CI_DIR/aldeia.zip" --type zip --clean true --restart false \
  --enable-kudu-warmup false --track-status false
# Confirmar sucesso da publicação antes de arrancar:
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
curl --fail --silent --show-error https://aldeia-adormece-dc.azurewebsites.net/health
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
