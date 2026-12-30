import type { PriceTable, Session } from '../shared/contracts.ts'
import { RequestError } from './apiError.ts'
import type { Account } from './auth/sessionTokens.ts'
import type { CustomerRecord, CustomerRepository } from './customers/customerRepository.ts'
import type { SalesPolicy } from './sales/salesPolicy.ts'

interface AccountServiceOptions {
  customerRepository: CustomerRepository
  priceTables: PriceTable[]
  defaultPriceTableCode: string
  salesPolicy: SalesPolicy
}

/** Decide o que cada usuário pode ver e para qual cliente a venda vale. */
export class AccountService {
  private readonly options: AccountServiceOptions

  constructor(options: AccountServiceOptions) {
    this.options = options
  }

  async getCustomer({ customerCode }: Account): Promise<CustomerRecord> {
    const [customer] = await this.options.customerRepository.findCustomers([customerCode])
    if (!customer) throw new RequestError(409, 'businessRule', 'Cliente não encontrado no cadastro. Fale com a loja.')
    return customer
  }

  async getOrderPriceTable(account: Account): Promise<string> {
    return (await this.getCustomer(account)).priceTableCode ?? this.options.defaultPriceTableCode
  }

  /** Quem compra só vê a própria tabela. Quem vende consulta todas as liberadas. */
  async selectPriceTable(account: Account, requestedCode: string): Promise<string> {
    const orderPriceTable = await this.getOrderPriceTable(account)
    if (!requestedCode || requestedCode === orderPriceTable) return orderPriceTable
    const isAllowed = account.user.role === 'seller' && this.options.priceTables.some(({ code }) => code === requestedCode)
    if (!isAllowed) throw new RequestError(400, 'invalidRequest', 'Tabela de preço não liberada.')
    return requestedCode
  }

  async describe(account: Account): Promise<Session> {
    const { customerRepository, defaultPriceTableCode, priceTables, salesPolicy } = this.options
    const { user } = account
    const { priceTableCode, ...customer } = await this.getCustomer(account)
    const customers = await customerRepository.findCustomers(user.customerCodes)
    const orderPriceTableCode = priceTableCode ?? defaultPriceTableCode
    return {
      login: user.login,
      userName: user.name,
      role: user.role,
      maxDiscountPercent: user.maxDiscountPercent,
      customer,
      customers: customers.map(({ code, name }) => ({ code, name })),
      priceTables: user.role === 'seller' ? priceTables : priceTables.filter(({ code }) => code === orderPriceTableCode),
      orderPriceTableCode,
      paymentTerms: salesPolicy.paymentTerms,
      deliveryOptions: salesPolicy.deliveryOptions,
    }
  }
}
