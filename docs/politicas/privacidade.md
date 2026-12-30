# Política de privacidade e dados

Versão 0.2 · 29/12/2026 · Minuta, aguardando revisão jurídica.
Referência: Guia Seguro, controles LEG e SEC-006.

## O que o Nvendas trata hoje

| Dado | Finalidade | Onde fica | Prazo |
| --- | --- | --- | --- |
| Usuário, nome, clientes atendidos e hash da senha | Identificar quem compra ou vende | Arquivo no servidor da loja; na demonstração, variável protegida da Vercel | Até a loja remover o acesso |
| Cookie de sessão | Manter a pessoa conectada | Aparelho do usuário | 8 horas, ou até sair |
| Bloqueio, limite, saldo e títulos vencidos do cliente | Aplicar as regras de crédito | Sankhya; memória do servidor por 30 segundos | Conforme o Sankhya |
| Pedido de compra e observação | Atender o pedido | Sankhya | Conforme o Sankhya |
| Tentativas de entrada | Impedir adivinhação de senha | Memória do servidor | 15 minutos |
| Carrinho, pedidos e configurações | Continuar, consultar ou repetir a compra | Só no aparelho, separado por usuário e cliente | Últimos 30 pedidos. O cliente apaga a lista em Ajustes |
| Itens e total do pedido | Gerar a mensagem de venda | Memória do servidor | Até reiniciar o servidor |
| Endereço IP | Limitar abuso | Memória do servidor | Um minuto |
| Endereço IP e dados da conexão | Hospedar o site | Vercel, possivelmente fora do Brasil | Conforme a Vercel |

O site não pede telefone, documento ou endereço. O único cookie é o da sessão, necessário para entrar, e não há rastreamento. A conversa no WhatsApp segue os termos do próprio WhatsApp.

## Regras

- Pedir um dado novo exige finalidade, base legal e prazo registrados aqui antes (LEG-004, LEG-005, LEG-011).
- A explicação aparece no ponto da coleta (LEG-001, UX-022).
- Testes usam dados fictícios (LEG-019).
- Dado pessoal não entra em log, commit ou conversa com IA (LEG-014).

## Antes de publicar

- Definir o controlador dos dados e o canal de privacidade (LEG-009).
- Revisar a hospedagem na Vercel, o uso da API oficial do WhatsApp e a transferência internacional (LEG-007, LEG-016).
- Revisar com o jurídico o resumo de privacidade que já aparece no site (LEG-001).
