import type { Customer } from '../../shared/contracts.ts'

export interface CustomerRecord extends Customer {
  /** Nulo usa a tabela padrão da loja. */
  priceTableCode: string | null
}

export interface CustomerRepository {
  findCustomers(codes: string[]): Promise<CustomerRecord[]>
}
