import { z } from 'zod'

const requestTimeoutMs = 30_000
const successStatus = '1'
const expiredSessionStatus = '3'

const responseSchema = z.object({
  status: z.coerce.string(),
  statusMessage: z.string().optional(),
  responseBody: z.unknown().optional(),
})
const loginSchema = z.object({ jsessionid: z.object({ $: z.string().min(1) }) })
const querySchema = z.object({ rows: z.array(z.array(z.unknown())) })

type SankhyaModule = 'mge' | 'mgecom'
type SankhyaResponse = z.infer<typeof responseSchema>

export interface SankhyaCredentials {
  baseUrl: string
  user: string
  password: string
}

export class SankhyaClient {
  private readonly credentials: SankhyaCredentials
  private readonly sendRequest: typeof fetch
  private session: Promise<string> | null = null

  constructor(credentials: SankhyaCredentials, sendRequest: typeof fetch = fetch) {
    this.credentials = credentials
    this.sendRequest = sendRequest
  }

  /** O serviço não aceita parâmetros: monte o SQL só com texto fixo e números já validados. */
  async query(sql: string): Promise<unknown[][]> {
    const responseBody = await this.callService('DbExplorerSP.executeQuery', { sql })
    return querySchema.parse(responseBody).rows
  }

  async callService(serviceName: string, requestBody: object, moduleName: SankhyaModule = 'mge'): Promise<unknown> {
    let response = await this.post(moduleName, serviceName, requestBody, await this.openSession())
    if (response.status === expiredSessionStatus) {
      this.session = null
      response = await this.post(moduleName, serviceName, requestBody, await this.openSession())
    }
    return this.readBody(serviceName, response)
  }

  private openSession(): Promise<string> {
    this.session ??= this.login().catch((error: unknown) => {
      this.session = null
      throw error
    })
    return this.session
  }

  private async login(): Promise<string> {
    const serviceName = 'MobileLoginSP.login'
    const response = await this.post('mge', serviceName, {
      NOMUSU: { $: this.credentials.user },
      INTERNO: { $: this.credentials.password },
      KEEPCONNECTED: { $: 'S' },
    })
    return loginSchema.parse(this.readBody(serviceName, response)).jsessionid.$
  }

  private readBody(serviceName: string, response: SankhyaResponse): unknown {
    if (response.status === successStatus) return response.responseBody
    throw new Error(`Sankhya recusou ${serviceName}: ${response.statusMessage ?? 'sem detalhes'}`)
  }

  private async post(
    moduleName: SankhyaModule,
    serviceName: string,
    requestBody: object,
    sessionId?: string,
  ): Promise<SankhyaResponse> {
    const url = new URL(`/${moduleName}/service.sbr`, this.credentials.baseUrl)
    url.search = new URLSearchParams({ serviceName, outputType: 'json' }).toString()
    // O módulo mgecom ignora o cookie de sessão do mge e só aceita a sessão na URL.
    if (moduleName === 'mgecom' && sessionId) url.searchParams.set('mgeSession', sessionId)
    const response = await this.sendRequest(url, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...(sessionId && { Cookie: `JSESSIONID=${sessionId}` }),
      },
      body: JSON.stringify({ serviceName, requestBody }),
      signal: AbortSignal.timeout(requestTimeoutMs),
    })
    if (!response.ok) throw new Error(`Sankhya respondeu HTTP ${response.status} em ${serviceName}`)
    const charset = /charset=([\w-]+)/i.exec(response.headers.get('content-type') ?? '')?.[1] ?? 'utf-8'
    return responseSchema.parse(JSON.parse(new TextDecoder(charset).decode(await response.arrayBuffer())))
  }
}
