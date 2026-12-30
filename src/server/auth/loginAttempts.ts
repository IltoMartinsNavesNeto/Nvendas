const maxFailures = 5
const lockDurationMs = 15 * 60_000
const maxTrackedLogins = 10_000

interface FailureRecord {
  count: number
  expiresAt: number
}

/** Freia a adivinhação de senha contra um usuário, mesmo vinda de vários endereços. */
export class LoginAttempts {
  private readonly failuresByLogin = new Map<string, FailureRecord>()

  isLocked(login: string, now = Date.now()): boolean {
    return this.getActiveRecord(login, now).count >= maxFailures
  }

  /** Conta antes de conferir a senha, para que tentativas simultâneas não passem do limite. */
  registerAttempt(login: string, now = Date.now()): void {
    const count = this.getActiveRecord(login, now).count + 1
    this.failuresByLogin.delete(login)
    if (this.failuresByLogin.size >= maxTrackedLogins) {
      const oldestLogin = this.failuresByLogin.keys().next().value
      if (oldestLogin !== undefined) this.failuresByLogin.delete(oldestLogin)
    }
    this.failuresByLogin.set(login, { count, expiresAt: now + lockDurationMs })
  }

  clear(login: string): void {
    this.failuresByLogin.delete(login)
  }

  private getActiveRecord(login: string, now: number): FailureRecord {
    const record = this.failuresByLogin.get(login)
    return record && record.expiresAt > now ? record : { count: 0, expiresAt: 0 }
  }
}
