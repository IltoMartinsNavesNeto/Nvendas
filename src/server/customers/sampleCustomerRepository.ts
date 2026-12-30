import type { CustomerRecord, CustomerRepository } from './customerRepository.ts'

// Empresas fictícias, uma para cada situação que as regras precisam mostrar.
export const sampleCustomers: CustomerRecord[] = [
  {
    code: '101',
    name: 'Terraplenagem Horizonte',
    isBlocked: false,
    overdueInvoiceCount: 0,
    creditLimitCents: 2_000_000,
    openBalanceCents: 350_000,
    priceTableCode: null,
  },
  {
    code: '102',
    name: 'Locadora Serra Azul',
    isBlocked: false,
    overdueInvoiceCount: 2,
    creditLimitCents: 5_000_000,
    openBalanceCents: 1_280_000,
    priceTableCode: 'atacado',
  },
  {
    code: '103',
    name: 'Construtora Vale Norte',
    isBlocked: false,
    overdueInvoiceCount: 0,
    creditLimitCents: 100_000,
    openBalanceCents: 60_000,
    priceTableCode: null,
  },
]

export class SampleCustomerRepository implements CustomerRepository {
  async findCustomers(codes: string[]): Promise<CustomerRecord[]> {
    return sampleCustomers.filter(({ code }) => codes.includes(code))
  }
}
