import type { StoreInfo } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'

interface StoreConditionsProps {
  store: StoreInfo
  onClose: () => void
}

export function StoreConditions({ store, onClose }: StoreConditionsProps) {
  const { company, minimumOrderCents, minimumInstallmentCents, isDemo } = store
  const contacts = [company.email, company.whatsappNumber && `WhatsApp +${company.whatsappNumber}`].filter(Boolean)
  return (
    <article className="storeConditions">
      <header>
        <h2 id="dialogTitle">Nossas políticas</h2>
        <button type="button" className="quietButton" onClick={onClose}>
          Fechar
        </button>
      </header>
      {isDemo && <p className="hint">Texto de exemplo. Nesta demonstração nada é vendido nem entregue.</p>}

      <h3>Quem vende</h3>
      {company.name ? (
        <p>{[company.name, company.document && `CNPJ ${company.document}`, company.address].filter(Boolean).join(', ')}</p>
      ) : (
        <p>A loja ainda não informou nome, CNPJ e endereço.</p>
      )}
      <p>{contacts.length > 0 ? `Atendimento: ${contacts.join(' ou ')}` : 'A loja ainda não informou o contato.'}</p>

      <h3>Preço e pedido</h3>
      <ul>
        <li>O preço segue a tabela do cliente e é conferido outra vez na confirmação.</li>
        <li>Desconto e entrega aparecem separados antes de confirmar.</li>
        <li>Imposto por substituição tributária, quando houver, é somado na nota fiscal.</li>
        {minimumOrderCents > 0 && <li>O pedido mínimo é {formatCents(minimumOrderCents)} em produtos.</li>}
        <li>Itens de caixa fechada são vendidos só em múltiplos da embalagem.</li>
      </ul>

      <h3>Pagamento e crédito</h3>
      <ul>
        <li>Compra a prazo depende do crédito disponível e de não haver boleto vencido.</li>
        {minimumInstallmentCents > 0 && <li>Cada parcela tem pelo menos {formatCents(minimumInstallmentCents)}.</li>}
      </ul>

      <h3>Cancelar e desistir</h3>
      <ul>
        <li>Peça o cancelamento em Pedidos. A loja confirma se o pedido ainda não foi faturado.</li>
        <li>Quem compra como consumidor pode desistir em até 7 dias depois de receber, sem custo.</li>
      </ul>

      <h3>Seus dados</h3>
      <ul>
        <li>O login usa um cookie necessário, que termina em 8 horas. Não há cookie de publicidade.</li>
        <li>Carrinho e lista de pedidos ficam neste aparelho. Você apaga a lista em Ajustes.</li>
        <li>Para confirmar a compra, a loja consulta seu cadastro, crédito e títulos em aberto.</li>
      </ul>

      <h3>Segurança</h3>
      <ul>
        <li>A loja não consegue ler sua senha: só guardamos um código gerado a partir dela.</li>
        <li>Cinco senhas erradas bloqueiam o usuário por 15 minutos.</li>
        <li>Cada pessoa só vê os clientes e preços ligados ao seu usuário.</li>
      </ul>
    </article>
  )
}
