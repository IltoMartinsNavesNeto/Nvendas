import type { DeliveryOption, PaymentTerm } from '../../shared/contracts.ts'

export interface SalesPolicy {
  minimumOrderCents: number
  minimumInstallmentCents: number
  paymentTerms: PaymentTerm[]
  deliveryOptions: DeliveryOption[]
}

/** Valores fictícios. A loja define os dela antes de vender. */
export const samplePolicy: SalesPolicy = {
  minimumOrderCents: 15_000,
  minimumInstallmentCents: 10_000,
  paymentTerms: [
    { code: 'pix', name: 'Pix', dueInDays: [0], discountPercent: 2 },
    { code: 'boleto28', name: 'Boleto em 28 dias', dueInDays: [28], discountPercent: 0 },
    { code: 'boleto306090', name: 'Boleto em 30, 60 e 90 dias', dueInDays: [30, 60, 90], discountPercent: 0 },
  ],
  deliveryOptions: [
    { code: 'entrega', name: 'Entrega', feeCents: 4_500, freeFromCents: 100_000, businessDays: 3 },
    { code: 'retirada', name: 'Retirar na loja', feeCents: 0, freeFromCents: null, businessDays: 1 },
  ],
}

interface ErpPolicyOptions {
  negotiationCode: number
  negotiationName: string
  minimumOrderCents: number
}

/** O gateway do Sankhya ainda não grava frete, desconto nem prazo, então esta política não os oferece. */
export function createErpPolicy(options: ErpPolicyOptions): SalesPolicy {
  return {
    minimumOrderCents: options.minimumOrderCents,
    minimumInstallmentCents: 0,
    paymentTerms: [
      { code: String(options.negotiationCode), name: options.negotiationName, dueInDays: [0], discountPercent: 0 },
    ],
    deliveryOptions: [
      { code: 'combinar', name: 'A combinar com a loja', feeCents: 0, freeFromCents: null, businessDays: null },
    ],
  }
}
