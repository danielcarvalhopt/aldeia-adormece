# Regras do jogo

A fonte de verdade é `public/assets/livro-regras.pdf`, a edição incluída neste repositório. Consultar `docs/AUDITORIA-REGRAS.md` antes de alterar o motor, poderes, votação, vitórias, pontuação ou informação visível aos jogadores.

- Preservar as regras originais. Feedback de jogadores/agentes e testes existentes não substituem o livro.
- Para corrigir uma regra, registar a página e acrescentar um teste de regressão que reproduza o desvio.
- Não converter ambiguidades do livro em regras alegadamente oficiais. Documentar a interpretação e obter esclarecimento quando necessário; não alterar silenciosamente as interpretações aprovadas pelo utilizador em `docs/AUDITORIA-REGRAS.md`. Os quatro grupos dessa auditoria já foram aprovados, não pedir aprovação novamente para os implementar ou manter.
- Variantes de regras precisam de um pedido explícito e devem ficar separadas do comportamento original.
- Mudanças visuais/históricos não podem antecipar revelações, confirmar alegações privadas, impedir blefes ou alterar ações e condições de vitória.
- Executar os testes e o build após mudanças ao jogo. Não publicar no Azure sem pedido: o utilizador adiou a publicação.
