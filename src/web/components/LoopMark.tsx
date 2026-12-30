export type LoopStage = 'empty' | 'half' | 'full' | 'sending'

const backPath = 'M148 36C148 6 122 6 107 28L69 84C54 106 28 106 28 76'
const frontPath = 'M28 76V36C28 6 54 6 69 28L107 84C122 106 148 106 148 76V36'
const loopPath = `${frontPath}C148 6 122 6 107 28L69 84C54 106 28 106 28 76`

/** O N infinito como barra de progresso: a frente é a primeira metade e o fundo é a segunda. */
export function LoopMark({ stage }: { stage: LoopStage }) {
  return (
    <svg className="loopMark" data-stage={stage} viewBox="0 0 176 112" aria-hidden="true">
      <mask id="loopCrossing" maskUnits="userSpaceOnUse" x="0" y="0" width="176" height="112">
        <rect width="176" height="112" fill="#fff" />
        <path d="M72 33L104 79" stroke="#000" strokeWidth={36} />
      </mask>
      <g mask="url(#loopCrossing)">
        <path className="loopTrack" d={backPath} />
        <path className="loopBack" d={backPath} pathLength={100} />
      </g>
      <path className="loopTrack" d={frontPath} />
      <path className="loopFront" d={frontPath} pathLength={100} />
      <path className="loopLight" d={loopPath} pathLength={100} />
    </svg>
  )
}
