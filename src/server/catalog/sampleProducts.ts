import type { PriceTable } from '../../shared/contracts.ts'

export const samplePriceTables: PriceTable[] = [
  { code: 'varejo', name: 'Varejo' },
  { code: 'atacado', name: 'Atacado' },
]

export interface SampleProduct {
  code: string
  name: string
  category: string
  unit: string
  stockQuantity: number
  quantityStep: number
  pricesByTable: Record<string, number>
}

function sampleProduct(
  code: string,
  name: string,
  category: string,
  unit: string,
  stockQuantity: number,
  retailCents: number,
  wholesaleCents: number,
  quantityStep = 1,
): SampleProduct {
  return {
    code,
    name,
    category,
    unit,
    stockQuantity,
    quantityStep,
    pricesByTable: { varejo: retailCents, atacado: wholesaleCents },
  }
}

// Dados fictícios. Os códigos e preços não correspondem ao cadastro da BMC.
export const sampleProducts: SampleProduct[] = [
  sampleProduct('1001', 'Filtro de óleo do motor', 'Filtros', 'un', 48, 8990, 7990),
  sampleProduct('1002', 'Filtro de ar primário', 'Filtros', 'un', 22, 24500, 21900),
  sampleProduct('1003', 'Filtro de combustível separador', 'Filtros', 'un', 0, 18750, 16900),
  sampleProduct('1004', 'Filtro hidráulico de retorno', 'Filtros', 'un', 15, 31200, 28500),
  sampleProduct('1005', 'Filtro de cabine', 'Filtros', 'un', 40, 11900, 10500),
  sampleProduct('1006', 'Kit de filtros, revisão de 500 horas', 'Filtros', 'kit', 14, 64900, 58900),
  sampleProduct('2001', 'Óleo de motor 15W-40, 20 litros', 'Lubrificantes', 'balde', 36, 52900, 48900),
  sampleProduct('2002', 'Óleo hidráulico ISO 46, 20 litros', 'Lubrificantes', 'balde', 27, 43900, 40500),
  sampleProduct('2003', 'Graxa de lítio, 10 kg', 'Lubrificantes', 'balde', 12, 28990, 26500),
  sampleProduct('2004', 'Fluido de arrefecimento, 5 litros', 'Lubrificantes', 'galão', 60, 9490, 8490),
  sampleProduct('2005', 'Óleo de transmissão, 20 litros', 'Lubrificantes', 'balde', 8, 61900, 56900),
  sampleProduct('3001', 'Correia do alternador', 'Motor', 'un', 18, 13900, 12400),
  sampleProduct('3002', 'Vela aquecedora', 'Motor', 'un', 80, 7650, 6890, 4),
  sampleProduct('3003', 'Bomba de água', 'Motor', 'un', 4, 68900, 63900),
  sampleProduct('3004', 'Válvula termostática', 'Motor', 'un', 11, 21500, 19200),
  sampleProduct('3005', 'Jogo de juntas do motor', 'Motor', 'jogo', 2, 189000, 174000),
  sampleProduct('4001', 'Dente de caçamba', 'Caçamba', 'un', 120, 15900, 13900),
  sampleProduct('4002', 'Pino trava do dente', 'Caçamba', 'un', 240, 1890, 1590, 10),
  sampleProduct('4003', 'Lâmina de corte lateral', 'Caçamba', 'un', 6, 89900, 82900),
  sampleProduct('4004', 'Pino da caçamba', 'Caçamba', 'un', 16, 48700, 44500),
  sampleProduct('4005', 'Bucha do braço', 'Caçamba', 'un', 0, 32900, 29900),
  sampleProduct('5001', 'Lanterna de trabalho LED', 'Elétrica', 'un', 33, 21900, 19500),
  sampleProduct('5002', 'Bateria 150 Ah', 'Elétrica', 'un', 9, 119900, 109900),
  sampleProduct('5003', 'Relé auxiliar 24 V', 'Elétrica', 'un', 75, 3490, 2990),
  sampleProduct('5004', 'Sensor de pressão do óleo', 'Elétrica', 'un', 19, 27900, 24900),
  sampleProduct('6001', 'Rolete inferior', 'Material rodante', 'un', 20, 78900, 72900),
  sampleProduct('6002', 'Rolete superior', 'Material rodante', 'un', 10, 59900, 54900),
  sampleProduct('6003', 'Roda guia', 'Material rodante', 'un', 3, 349000, 324000),
  sampleProduct('6004', 'Parafuso de sapata com porca', 'Material rodante', 'un', 600, 1290, 1090, 50),
]
