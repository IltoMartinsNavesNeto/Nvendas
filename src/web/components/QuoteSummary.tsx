import type { Installment, Quote, RuleIssue } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'
import { Icon } from './Icon.tsx'

const formatInstallment = ({ amountCents, dueInDays }: Installment) =>
  dueInDays === 0 ? 'À vista' : `${formatCents(amountCents)} em ${dueInDays} dias`

interface QuoteSummaryProps {
  quote: Quote
  isCurrent: boolean
}

export function QuoteSummary({ quote, isCurrent }: QuoteSummaryProps) {
  const { subtotalCents, discountCents, deliveryFeeCents, installments, missingForFreeDeliveryCents } = quote
  return (
    <div className="quoteSummary" aria-busy={!isCurrent}>
      <dl className="numeric">
        <div>
          <dt>Produtos</dt>
          <dd>{formatCents(subtotalCents)}</dd>
        </div>
        {discountCents > 0 && (
          <div>
            <dt>Desconto</dt>
            <dd>-{formatCents(discountCents)}</dd>
          </div>
        )}
        <div>
          <dt>Entrega</dt>
          <dd>{deliveryFeeCents > 0 ? formatCents(deliveryFeeCents) : 'Sem custo'}</dd>
        </div>
      </dl>
      {missingForFreeDeliveryCents > 0 && (
        <p className="hint">Faltam {formatCents(missingForFreeDeliveryCents)} para a entrega grátis.</p>
      )}
      <p className="hint numeric">Pagamento: {installments.map(formatInstallment).join(' · ')}</p>
      <p className="hint">Imposto por substituição, quando houver, é somado na nota.</p>
    </div>
  )
}

export function OrderIssues({ issues }: { issues: RuleIssue[] }) {
  return (
    <ul className="orderIssues" aria-live="polite">
      {issues.map(({ code, message }) => (
        <li key={code}>
          <Icon name="alert" />
          {message}
        </li>
      ))}
    </ul>
  )
}
