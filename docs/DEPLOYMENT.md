# Deployment no Azure — A Aldeia Adormece

Decisão: usar a subscrição Azure existente e partilhar o plano Linux B1 `asp-socios-arcum`, no grupo `rg-socios-arcum`, em West Europe. Branch principal: `master`. Publicada em 7 de dezembro de 2026: https://aldeia-adormece-dc.azurewebsites.net.

Versão publicada: `a185ce4517c4100a9fc5f08012f651b86926e740`. [CI validado e pacote utilizado](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/47733502962). Deployment Azure: `31cf6892-fae9-4e5c-8caf-e004882b912b`.

## Resultado da publicação

- CI Linux: 76 testes aprovados e partida completa sobre o ZIP autónomo.
- HTTPS: `/health`, página e assets JS/CSS responderam 200; áudio respondeu 206 ao pedido por intervalo.
- Teste remoto: narrador + oito jogadores por WSS, partida completa, privacidade, desacordo e consenso da alcateia, reconexão e recuperação da sala e nota privada após `az webapp restart`: aprovado.
- O teste remoto precisou de intervalos maiores entre ações do que o teste local para observar broadcasts entre clientes. Isto não substitui testes presenciais em redes móveis nem validação visual em dispositivos reais. O navegador automatizado não respondeu nesta sessão.
- As três aplicações preexistentes continuaram com estado `Running`. Não foi possível obter as métricas CPU/memória pela consulta usada; capacidade sob carga prolongada continua por medir.
- SHA-256 do ZIP publicado: `1d11be102f86bd32e69a31816f2db3234d57e8a174952668212e5fe57292de21`.

## Atualização da interface mobile

Em 7 de dezembro foi publicada a interface `6286c60`, validada pelo CI, através de três deployments estáticos (JavaScript, CSS e por último `dist/index.html`), todos com `--restart false`. O servidor e as ligações existentes não foram reiniciados. [Relatório da revisão mobile](MOBILE-QA.md). O pacote completo desse commit continua disponível no CI para futuras publicações integrais.

Em 7 de dezembro foi publicada também a correção Safari iOS `547e9e2`, pelo
mesmo processo estático, sem reiniciar o servidor. [CI com 78 testes e validação
do pacote](https://github.com/danielcarvalhopt/aldeia-adormece/actions/runs/47815373632).
Os SHA-256 de HTML, JavaScript e CSS públicos coincidem com o artefacto do CI;
`/health` respondeu 200. A revisão de teclado usa XCTest no Safari iOS, conforme
as instruções e limites no relatório mobile.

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

A configuração aponta para a subscrição selecionada no Azure CLI. Confirmar que é a subscrição pretendida com `az account show`. O nome `aldeia-adormece-dc` está nos parâmetros; caso indisponível, escolher outro antes de criar a app.

Rever as alterações sem criar recursos:

```sh
az deployment group what-if --resource-group rg-socios-arcum \
  --template-file infra/azure.bicep --parameters infra/azure.bicepparam
```

Criar a app e publicar apenas quando se avançar com o deployment:

```sh
az deployment group create --resource-group rg-socios-arcum \
  --template-file infra/azure.bicep --parameters infra/azure.bicepparam
az webapp stop --resource-group rg-socios-arcum --name aldeia-adormece-dc
az webapp deploy --resource-group rg-socios-arcum --name aldeia-adormece-dc \
  --src-path output/deploy/aldeia.zip --type zip --clean true --restart false \
  --enable-kudu-warmup false --track-status false
az webapp start --resource-group rg-socios-arcum --name aldeia-adormece-dc
az webapp show --resource-group rg-socios-arcum --name aldeia-adormece-dc \
  --query defaultHostName -o tsv
```

Confirmar o resultado com `az webapp log deployment list -g rg-socios-arcum -n aldeia-adormece-dc`: `status: 4` e `complete: true` indicam sucesso. Um timeout do comando não significa que a operação no Azure tenha parado; verificar os logs antes de repetir. No primeiro deployment o serviço de publicação demorou vários minutos a arrancar.

Parar explicitamente esta app evita dois processos escritores durante a substituição da versão. Há interrupção; publicar sem partidas em curso. Nunca parar nem reiniciar o plano partilhado ou as outras apps. Se a publicação falhar, investigar o build Oryx e repor o ZIP anterior antes de arrancar.

## Verificações no Azure antes de abrir o piloto

1. `/health` responde 200; página, cartas, créditos e música carregam, incluindo HTTP Range.
2. Narrador e jogadores ligam por WSS em Wi-Fi e dados móveis; convites usam o hostname HTTPS real.
3. Uma partida com Cupido, Caçador e consenso da alcateia; retoma após suspensão do telemóvel.
4. Reiniciar apenas esta app e recuperar sala e escolhas confirmadas.
5. Observar memória/CPU do plano durante o teste e impacto nas outras aplicações.
6. Definir retenção de salas e backups antes de uso público prolongado. Ainda não há limpeza automática nem backup externo configurado. O armazenamento persistente protege de reinícios, não substitui backups.

## Recuperação

Manter o ZIP e SHA da versão publicada. Para rollback, parar esta app, publicar o ZIP anterior compatível com os dados e voltar a arrancar. Não restaurar dados automaticamente ao reverter código.

Antes de uma alteração de formato, parar a app e guardar uma cópia privada de `/home/aldeia-data/rooms.json` fora do serviço. O ficheiro contém tokens e identidades: nunca o publicar como artefacto de CI. Ensaiar a restauração numa pasta isolada, primeiro localmente, e depois no alojamento numa janela sem partidas. Backups Azure e respetiva retenção precisam de configuração explícita.

## Referências

- [App Service Linux](https://learn.microsoft.com/en-us/troubleshoot/azure/app-service/faqs-app-service-linux)
- [Armazenamento e sistema de ficheiros](https://learn.microsoft.com/en-us/azure/app-service/operating-system-functionality)
- [Boas práticas de deployment](https://learn.microsoft.com/en-us/azure/app-service/deploy-best-practices)
