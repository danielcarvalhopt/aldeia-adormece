# Cinco mesas emparelhadas de 25 jogadores

Estes testes de interface são locais e manuais. Não são carregados pela aplicação publicada. Requerem Node 24, as dependências do projeto, um build atual e Chromium instalado para Playwright. Para usar outro executável Chromium, definir `QA_CHROME`.

Na raiz do projeto, com as portas 3271–3275 e 3281–3285 livres, executar

```sh
npm run build
node --test tests/agent-strategy.test.js tests/agent-memory.test.js
bash tests/ui/agents/run.sh
QA_MEMORY=initial bash tests/ui/agents/run.sh
node tests/ui/agents/compare-memory.mjs
node tests/ui/agents/replay.mjs
```

Para uma única mesa, usar por exemplo `bash tests/ui/agents/run.sh 4`. Arquivar a pasta de resultados de uma mesa antes de a repetir. A execução cria dados descartáveis em `tmp/fifth` e resultados em `output/fifth/25-N`. O controlo usa as pastas equivalentes com o sufixo Control. Estes ficheiros incluem identidades, cartas e decisões privadas de agentes fictícios. Não publicar os ficheiros brutos. A rotina pressupõe uma máquina de teste local numa rede de confiança.

## Preservar a referência e retomar

Para repetir os testes sem tocar nos resultados existentes, usar uma cópia limpa do código. A partir da raiz do repositório, com Node 24, executar numa nova sessão de terminal. Para testar uma versão futura substituir `HEAD` pela revisão pretendida se necessário.

```sh
destino=$(mktemp -d)
git archive HEAD | tar -xf - -C "$destino"
cd "$destino"
npm ci
npx playwright install chromium
```

A seguir, usar os comandos de arranque acima. A comparação completa requer os dois grupos com as cinco mesas. Nos testes de animação, manter os mesmos perfis, cartas, pares, sementes e dimensões de ecrã para distinguir diferenças de apresentação de mudanças no desenrolar do jogo.

### Arquivo privado de 12 de dezembro de 2026

Na máquina de origem, `arquivo-local/agentes-2026-12-12/` contém um instantâneo do código, os registos privados, um inventário com SHA-256 por ficheiro e as somas de verificação dos arquivos. Esta pasta está excluída do Git. Guardar o conjunto em local privado se for necessário transferi-lo. Inclui sessões fictícias, decisões individuais, dados locais de teste e capturas. Não publicar os ficheiros brutos. A cópia não é cifrada.

Para consultar os dados arquivados sem criar ou alterar salas, executar a partir da raiz do projeto. As duas verificações e a medição abaixo usam apenas o Node 24. Não executar os antigos scripts de publicação presentes nos registos de trabalho.

```sh
arquivo="$PWD/arquivo-local/agentes-2026-12-12"
(cd "$arquivo" && shasum -a 256 -c SHA256SUMS)
destino=$(mktemp -d)
unzip -qo "$arquivo/codigo.zip" -d "$destino"
unzip -qo "$arquivo/registos.zip" -d "$destino"
cd "$destino"
node tests/ui/agents/compare-memory.mjs > pares.json
node tests/ui/agents/replay.mjs
node tests/ui/agents/measure.mjs qaD rematch third fourth fifth fifthControl > metricas.json
```

O histórico S1 preserva as propostas e os resultados mas apenas 100 dos 737 registos pessoais de votação. A reprodução determinística completa dos debates aplica-se à S5 e aos seus controlos. A pasta `tmp` arquivada inclui versões históricas e análises auxiliares. Os agentes da S1 usavam `tmp/qaD/run.mjs` e os perfis de `tmp/live25`. Para S2, S3 e S4, consultar respetivamente `tmp/third/previous`, `tmp/fourth/previous` e `tmp/fifth/original`. Em caso de dúvida, as distribuições e os dados de comparação estão nos ficheiros JSON documentados.

## Controlos

- `deals.json` contém apenas números dos jogadores, cartas, ordem dos lugares e pares extraídos das cinco mesas originais. Cada participante entra pelo formulário segundo essa ordem. O Cupido toca no mesmo par.
- `deal.mjs` fornece apenas ao módulo do jogo neste processo os índices da permutação do baralho. O gerador de códigos e identificadores mantém-se independente. O teste falha se as cartas lidas após a revelação forem diferentes. Nunca arrancar o serviço publicado com este módulo.
- `play.mjs` abre 26 sessões Chromium isoladas com toque. Cria, configura e conduz a sala pelos botões. As decisões são enviadas pelos formulários da aplicação. No fim, o narrador descarrega o histórico. O teste usa o modo Normal, cinco Lobecos, Vidente, Cupido, Caçador, Bruxa e 16 Aldeões comuns. Não elege a Insígnia nem encurta o jogo com a confirmação de empate técnico.
- Os perfis base em `profiles` conservam a rotação de cinco lugares entre ensaios. A ordem de intervenção e desempates internos continuam aleatórios. Cartas iguais não garantem ações iguais.

## Informação e estratégia

A conversa presencial é simulada fora da aplicação. O controlador lê cada caixa privada no respetivo ecrã, as cartas públicas dos eliminados no separador da aldeia e os votos da alcateia apenas nos ecrãs autorizados. Os perfis recebem os seus próprios dados, propostas públicas e defesas. As cartas vivas observadas pelo controlador para conduzir os testes não são parâmetros de avaliação dos suspeitos.

Os agentes registam as próprias escolhas e as acusações públicas. Os nomes de quem votou em quem na aldeia não são obtidos do histórico privado do narrador para orientar decisões. A verdade de cada alegação é verificada pela estratégia apenas à medida que são reveladas as cartas. A Vidente cruza o número do jogador com as suas investigações. O primeiro Lobo por número na decisão noturna pode reclamar a identidade da Vidente enquanto a sua carta não tiver sido revelada. A defesa e a revisão precedem o único voto enviado por cada pessoa em cada escrutínio.

## Terceira série

- A rotação dos perfis determina a autonomia, a confiança nas denúncias, o ceticismo, a tolerância à pressão e o estilo da Bruxa. Cada ouvinte atribui credibilidade a cada fonte com base na sua predisposição e nas cartas entretanto reveladas.
- Entre defesa e revisão, os agentes podem questionar versões incompatíveis, apontar uma denúncia contrariada ou responder a uma defesa. A posição revista substitui a proposta para evitar contar duas vozes da mesma pessoa. As denúncias originais ficam na memória.
- Um Lobo pode sacrificar um aliado quando pelo menos dois jogadores externos à alcateia o acusam e o apoio supera ou iguala o limiar do perfil (22 a 46%). Um Lobo apaixonado por alguém de fora pode antecipar o sacrifício se o par e o aliado estiverem sob suspeita.
- Os apaixonados dão prioridade a quem ameaça o casal. Um Lobo pode vetar o ataque ao par enquanto existirem alternativas. O compromisso da alcateia continua a exigir confirmação por todos os elementos vivos.
- A Bruxa prudente reserva a cura na primeira noite salvo perigo para si ou para o par. A equilibrada e a ousada usam a primeira cura disponível. Os limiares para o veneno são 4,5, 2,9 e 1,75, respetivamente. A Bruxa evita duplicar um ataque que viu nessa noite, mas pode desconhecer a vítima depois de gastar a cura.
- O Caçador considera as acusações anteriores. Todos os pesos são heurísticas de teste. Os 25 agentes são programados e a conversa é simulada fora da aplicação.

## Quarta série · bluff opcional

A única política de decisão alterada em relação à S3 foi a falsa alegação de Vidente em `assessBluff`. A suspeita é escolhida como antes. Uma acusação comum é a opção por omissão. O porta-voz é o Lobo com o menor número na reunião noturna. Se sair antes do escrutínio não há substituição até à noite seguinte.

O porta-voz não reclama a carta se ela já foi revelada, se já reclamou antes, se o seu histórico tem pontuação de suspeita acima de 1 ou se o alvo é um aliado ou o seu par. As restantes condições usam só intervenções externas à alcateia ouvidas até à sua vez, pela seguinte ordem.

1. `counter` responde a uma denúncia de Vidente contra a alcateia.
2. `self` tenta desviar duas ou mais acusações próprias ou apenas uma se o alvo já tiver apoio e o ceticismo do perfil for inferior a 0,6.
3. `rescue` procura proteger a alcateia quando um Lobo tem pelo menos duas acusações e o alvo alternativo tem algum apoio, inferior ao máximo sobre um Lobo.
4. `late` assume o risco depois da primeira ronda quando há pressão, o alvo tem um apoio e o número da equipa noturna é pelo menos metade das opções disponíveis. Em desempate, o conjunto de opções pode ser pequeno mesmo numa mesa grande.
5. `wait` mantém a acusação normal. As restantes recusas ficam registadas separadamente.

A ordem de fala em `order.json` contém só números de lugares da S3, por escrutínio. O lançador mantém a ordem relativa de quem ainda participa e intercala os outros com uma semente por mesa e escrutínio. Não utiliza as escolhas anteriores como indícios. Os perfis mantêm o desempate aleatório. A repetição é emparelhada mas não determinística.

O ficheiro privado `bluff.jsonl` regista a avaliação sem a transmitir aos restantes perfis. O medidor cruza as propostas ouvidas com o porta-voz da noite e guarda no campo `bluff` de cada escrutínio apenas números de lugar, condições e motivo. `absent` significa que o porta-voz já saiu. Uma alegação é bem-sucedida na métrica imediata apenas se o alvo sair nesse escrutínio. Avaliar também a sobrevivência do autor e da equipa na ronda seguinte. Ver [relatório das quatro séries](../../../docs/agentes-quatro-series.html).

## Quinta série · memória pública

Em S5, a posição pública revista substitui a primeira proposta de todos os participantes, independentemente da equipa. Uma alegação de Vidente mantém o alvo inicial se a posição mudar. Quando o alvo se mantém, o registo conta uma única vez. Nenhuma decisão usa o histórico privado do narrador ou os votos privados de terceiros. O efeito começa depois do primeiro escrutínio, inclusive num desempate. O braço de controlo usa o mesmo código, com `QA_MEMORY=initial`, e mantém apenas a proposta inicial.

As sementes partem de `aldeia-20261212`. Os primeiros 32 bits de SHA-256, lidos em little endian sobre o vetor JSON da chave, mesa, ronda, etapa, jogador e ação, inicializam Mulberry32 para cada decisão síncrona. Propor e rever usam como etapa o identificador do escrutínio. Os perfis, incluindo as ações noturnas, recebem a mesma sequência para a mesma chave nas duas condições. A posição de fala usa o mecanismo fixo da S4. O navegador e os códigos de sessão mantêm a aleatoriedade própria. Os baralhos e os pares continuam a vir das cinco distribuições originais.

A reprodução local reconstrói as propostas, defesas, réplicas, revisões e votos a partir dos dados de cada jogador registados em cada escrutínio. O verificador confere as sementes, a primeira votação, a igualdade das escolhas até esse ponto, as posições guardadas e os álibis a partir da terceira ronda, sem contar desempates para os álibis. Os dados de comparação estão em [agentes-memoria.json](../../../docs/agentes-memoria.json) e o [relatório](../../../docs/agentes-memoria.html) separa os controlos das séries históricas.

## Preservar cada nova experiência

Consultar [o registo de conclusões](../../../docs/AGENTES.md) antes de alterar as estratégias. Guardar os dados de cada série em diretórios distintos, atualizando também a restrição de caminho de `deal.mjs` no servidor isolado. Não sobrescrever observações antigas. Para extrair métricas locais de uma ou mais séries completas, executar por exemplo

```sh
node tests/ui/agents/measure.mjs qaD rematch third fourth fifth fifthControl > tmp/metricas.json
```

O comando verifica as distribuições, os pares e os finais. Exporta contadores, números de lugares, decisões dos poderes e totais por alvo sem códigos de sala nem identificadores de sessão. O ficheiro [de referência](../../../docs/agentes-series.json) permite comparar com as quatro séries mesmo sem os históricos brutos. A ausência de uma métrica significa que a série não a registou. Acrescentar ao registo a observação, a evidência, a limitação e a próxima verificação. Um resultado em cinco mesas não determina o equilíbrio do jogo.
