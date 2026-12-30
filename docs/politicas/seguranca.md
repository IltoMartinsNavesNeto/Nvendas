# Política de segurança

Versão 0.2 · 29/12/2026 · Minuta, aguardando aprovação do responsável pelo projeto.
Referência: Guia Seguro, controles SEC, SC e GIT.

## Classificação

Risco **crítico**: o site fica exposto à internet e afeta diretamente o cliente.

## Regras

| Tema | Regra no Nvendas | Controle |
| --- | --- | --- |
| Segredos | Ficam em variáveis de ambiente, com valores diferentes por ambiente. Se vazar, troca primeiro e investiga depois. | SEC-001, GIT-012 |
| Autorização | O servidor decide tabela de preço, preço, estoque e total do pedido. O que vier do navegador é só intenção de compra. O cliente vem da sessão: quem vende só acessa a própria carteira, e quem compra só vê a própria tabela. | SEC-002 |
| Entrada | Senha guardada com scrypt e sal próprio. Cookie `HttpOnly`, `SameSite=Strict` e `Secure` em HTTPS, com 8 horas. Cinco erros bloqueiam o usuário por 15 minutos. | SEC-003 |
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
| Ver preço ou comprar por outro cliente | Cliente e tabela saem da sessão assinada, conferida a cada requisição | Testes de carteira e de tabela |
| Adivinhar senha | Limite por IP e por usuário; mesma resposta para usuário inexistente | Testes de bloqueio e de resposta igual |
| Forjar ou reutilizar sessão | Assinatura HMAC, validade e fim ao trocar a senha | Teste de sessão |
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
- A versão pública segue em demonstração, com dados fictícios. Aceita entrada sem senha e usuários de `DEMO_USERS`, guardados com hash na Vercel. Ligar o Sankhya a ela exige aprovação (SEC-002).
- Sair apaga o cookie daquele aparelho. Encerrar uma sessão copiada antes de 8 horas exige trocar a senha (SEC-003).
- Segundo fator para quem vende e recuperação de senha pelo próprio usuário (SEC-003).
- Usar banco de dados no lugar do arquivo de usuários antes de rodar em mais de um servidor.
- Antes do Sankhya real: guardar a chave do pedido em banco ou no próprio ERP. Hoje ela fica na memória e se perde ao reiniciar.
- Na Vercel, o limite por IP e o bloqueio por usuário valem por instância. Antes de abrir ao público, usar um limite compartilhado (SEC-005).
- Proteção da branch `main` e segunda revisão (GIT-007). Os commits já são assinados (GIT-003).
- Responsável e canal para relatar falhas (SEC-013).
- Plano de reversão testado antes de publicar (GIT-015).
