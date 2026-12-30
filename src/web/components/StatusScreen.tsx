import { LoopMark } from './LoopMark.tsx'

interface StatusScreenProps {
  isOffline: boolean
  onRetry: () => void
}

export function StatusScreen({ isOffline, onRetry }: StatusScreenProps) {
  return (
    <main className="statusScreen">
      <LoopMark stage={isOffline ? 'empty' : 'sending'} />
      <p role="status">{isOffline ? 'Sem conexão com a loja.' : 'Abrindo…'}</p>
      {isOffline && (
        <button type="button" className="secondaryButton" onClick={onRetry}>
          Tentar de novo
        </button>
      )}
    </main>
  )
}
