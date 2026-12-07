# Verificação mobile — 7 dezembro 2026

App testada: https://aldeia-adormece-dc.azurewebsites.net, sala de teste 400428. Navegador Chromium com viewport de 390 × 844 e 320 × 568. São testes em emulação, não num iPhone/Android físico; teclado nativo e comportamento específico do Safari ficam por validar.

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
