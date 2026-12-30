# Política de segurança

Versão 0.1 · 29/12/2026 · Minuta, aguardando aprovação do responsável pelo projeto.
Referência: Guia Seguro, controles SEC, SC e GIT.

## Classificação

Risco **crítico**: o site fica exposto à internet e afeta diretamente o cliente.

## Regras

| Tema | Regra no Nvendas | Controle |
| --- | --- | --- |
| Segredos | Ficam em variáveis de ambiente, com valores diferentes por ambiente. Se vazar, troca primeiro e investiga depois. | SEC-001, GIT-012 |
| Autorização | O servidor decide tabela de preço, preço, estoque e total do pedido. O que vier do navegador é só intenção de compra. A consulta mostra apenas as tabelas de `VISIBLE_PRICE_TABLES`. | SEC-002 |
| Entradas | Toda requisição passa por esquema com tipo, tamanho e limite. O serviço de consulta do Sankhya não aceita parâmetros, então só números validados entram no SQL. | SEC-004 |
| Limites | Taxa por IP, tamanho de corpo, paginação e tempo máximo nas chamadas externas. | SEC-005 |
| Dependências | Versão exata, arquivo de lock, origem e licença conferidas. Instalação sem scripts. | SEC-007, SC-001 |
| Erros | O cliente recebe mensagem simples, sem detalhe interno. | SEC-009 |
| Ambientes | Desenvolvimento usa dados fictícios ou a base de testes. Produção exige aprovação. | SEC-009 |
| ERP | Usuário próprio do Nvendas no Sankhya, só com as permissões necessárias. O `SUP` não vai para produção. | SEC-011 |
| Commits | Um assunto por commit, em Conventional Commits, com a participação da IA indicada. | GIT-009, GIT-010 |

## Modelo de ameaças

| Risco | Controle | Como verificar |
| --- | --- | --- |
| Alterar o preço pelo navegador | Servidor recalcula o total e recusa divergência | Teste `priceChanged` |
| Vender sem estoque | Servidor confere a quantidade ao fechar | Teste `insufficientStock` |
| Pedido duplicado por toque repetido | Chave única por tentativa; confirmar de novo não lança de novo | Testes de repetição e de falha na confirmação |
| Robôs e abuso da API | Limite de requisições por IP | Teste de limite |
| Texto malicioso na tela | React escapa o texto e a CSP bloqueia script externo | Teste de cabeçalhos |
| Vazar acesso ao ERP | Só o servidor conhece a credencial | Revisão do pacote do site |

## Exceções

| Controle | Motivo | Compensação | Rever em |
| --- | --- | --- | --- |
| SEC-003, sessão fora da URL | O módulo `mgecom` do Sankhya só aceita a sessão na URL | Só entre servidores, só nesse módulo e sem registrar a URL em log | Antes de usar a produção |

Aguardando aprovação do responsável.

## Pendências

- A base de testes responde só por `http`. Usar apenas na rede da empresa ou VPN, até haver HTTPS (SEC-006).
- A versão pública não acessa o Sankhya enquanto não houver login de cliente (SEC-002).
- Antes do Sankhya real: guardar a chave do pedido em banco ou no próprio ERP. Hoje ela fica na memória e se perde ao reiniciar.
- Na Vercel, o limite por IP vale por instância. Antes de abrir ao público, usar um limite compartilhado (SEC-005).
- Login do cliente e autorização por cliente (SEC-002, SEC-003).
- Proteção da branch `main` e segunda revisão (GIT-007). Os commits já são assinados (GIT-003).
- Responsável e canal para relatar falhas (SEC-013).
- Plano de reversão testado antes de publicar (GIT-015).
