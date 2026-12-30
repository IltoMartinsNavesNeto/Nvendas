# Regras de negócio

Versão 0.1 · 29/12/2026 · Minuta. Os valores da demonstração são fictícios e a loja precisa definir os dela.

O servidor aplica as regras na cotação e de novo na confirmação. O navegador só mostra o resultado.

## Venda entre empresas

| Regra | Como funciona | Demonstração | Base de testes |
| --- | --- | --- | --- |
| Tabela por cliente | Usa a tabela do cadastro ou, sem ela, a padrão da loja | Ligada | `TGFPAR.CODTAB` |
| Carteira | Quem vende só atende os clientes ligados ao seu usuário | 3 clientes | Definida ao criar o usuário |
| Pedido mínimo | Soma dos produtos antes do desconto | R$ 150,00 | `MINIMUM_ORDER_CENTS`, hoje desligado |
| Caixa fechada | Quantidade só em múltiplos da embalagem | Itens 3002, 4002 e 6004 | Desligada: `AGRUPMIN` está vazio |
| Limite de desconto | Cada usuário tem um máximo; quem compra não dá desconto | 5% | Desconto não oferecido |
| Boleto vencido | Impede compra a prazo e libera à vista | Locadora Serra Azul | Só há condição à vista |
| Crédito | A prazo, o total não passa do limite menos os títulos em aberto | Construtora Vale Norte | Só há condição à vista |
| Cadastro bloqueado | Não compra | Coberta por teste | `ATIVO` e `BLOQUEAR` |
| Parcela mínima | Vale quando há mais de uma parcela | R$ 100,00 | Não se aplica |
| Desconto à vista | Somado ao desconto do vendedor | Pix, 2% | Não oferecido |
| Entrega | Taxa fixa, grátis a partir de um valor já com desconto | R$ 45,00, grátis em R$ 1.000,00 | A combinar com a loja |

Preço, estoque e pedido repetido continuam conferidos na confirmação.

## Exigências legais

Valem para contrato de consumo, inclusive quando uma empresa compra como consumidora final. Referência: [Decreto 7.962/2013](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm).

| Exigência | Onde está | Situação |
| --- | --- | --- |
| Nome, CNPJ, endereço e contato (art. 2º, I e II) | Rodapé e condições de venda | Falta a loja preencher `COMPANY_*` |
| Despesas separadas no preço (art. 2º, IV) | Resumo do pedido | Falta calcular o ICMS-ST; o site avisa |
| Resumo e correção antes de fechar (art. 4º, I e II) | Seu pedido | Atendida |
| Confirmação imediata (art. 4º, III) | Tela de pedido confirmado | Atendida |
| Contrato que se possa guardar (art. 4º, IV) | Baixar resumo | Atendida em parte: falta o texto jurídico completo |
| Atendimento e cancelamento (art. 4º, V) | Pedir cancelamento, em Pedidos | Falta o número da loja. A resposta é em até 5 dias |
| Direito de arrependimento (art. 5º) | Condições de venda | Informado; o jurídico precisa revisar |

## Decisões pendentes da loja

- Pedido mínimo, parcela mínima, taxa e prazo de entrega, e desconto máximo por vendedor.
- Quem aprova um desconto acima do limite. Hoje o site recusa.
- Condições a prazo. Exigem que o lançamento no Sankhya grave a negociação escolhida.
- Limite de crédito. Nenhum cliente ativo da base de testes tem `LIMCRED` preenchido, e o controle parece estar na Renta.
- ICMS-ST no total antes da confirmação.
