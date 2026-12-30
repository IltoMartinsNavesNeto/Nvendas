import { useState } from 'react'
import { getAvailableCreditCents, type Customer, type Session } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'
import { getErrorMessage } from '../apiClient.ts'
import { Icon } from './Icon.tsx'

interface CustomerBarProps {
  session: Session
  onChangeCustomer: (customerCode: string) => Promise<void>
}

function describeCredit(customer: Customer): { text: string; needsAttention: boolean } {
  if (customer.isBlocked) return { text: 'Cadastro bloqueado', needsAttention: true }
  const { overdueInvoiceCount } = customer
  if (overdueInvoiceCount > 0) {
    const invoices = overdueInvoiceCount === 1 ? '1 boleto vencido' : `${overdueInvoiceCount} boletos vencidos`
    return { text: `${invoices}: só à vista`, needsAttention: true }
  }
  const availableCents = getAvailableCreditCents(customer)
  const text = availableCents === null ? 'Crédito definido pela loja' : `Crédito: ${formatCents(availableCents)}`
  return { text, needsAttention: false }
}

export function CustomerBar({ session, onChangeCustomer }: CustomerBarProps) {
  const [errorMessage, setErrorMessage] = useState('')
  const [isChanging, setIsChanging] = useState(false)
  const { customer, customers } = session
  const credit = describeCredit(customer)

  async function changeCustomer(customerCode: string) {
    setErrorMessage('')
    setIsChanging(true)
    try {
      await onChangeCustomer(customerCode)
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
      setIsChanging(false)
    }
  }

  return (
    <div className="customerBar">
      <Icon name="building" />
      {customers.length > 1 ? (
        <label>
          <span>Vendendo para</span>
          <select value={customer.code} disabled={isChanging} onChange={(event) => changeCustomer(event.target.value)}>
            {customers.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p>
          <span>Comprando para</span>
          <strong>{customer.name}</strong>
        </p>
      )}
      <p className={credit.needsAttention ? 'creditStatus needsAttention' : 'creditStatus'}>{credit.text}</p>
      {errorMessage && (
        <p className="errorMessage" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  )
}
