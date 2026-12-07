import { useMemo, type CSSProperties } from 'react'
import type { BgState, MarkerConfig } from './bridge'
import { minionLevel, rankComps } from './ranking'
import { useOverlayBridge } from './useOverlayBridge'

/** Lugares que se muestran al calibrar si no hay una tienda abierta. */
const CALIBRATION_SLOTS = 7

/**
 * Rectángulo del lugar `slot` en una fila centrada de `count` lugares. La configuración está en
 * píxeles reales; la ventana usa píxeles CSS, así que dividimos por el escalado de Windows.
 */
function slotStyle(config: MarkerConfig, slot: number, count: number): CSSProperties {
  const dpr = window.devicePixelRatio || 1
  const x = config.centerX + (slot - (count - 1) / 2) * config.spacing
  return {
    left: (x - config.width / 2) / dpr,
    top: (config.y - config.height / 2) / dpr,
    width: config.width / dpr,
    height: config.height / dpr,
  }
}

function LiveMarkers({ state, config }: { state: BgState; config: MarkerConfig }) {
  const targets = useMemo(() => {
    const owned = [...state.board, ...state.hand].map((m) => m.cardId)
    return new Set(rankComps(owned).map((m) => m.comp.id))
  }, [state.board, state.hand])

  return (
    <>
      {state.tavern.map((m) => {
        const level = minionLevel(m.cardId, targets)
        if (level === 'none') return null
        return (
          <div
            key={m.entityId}
            className={`marker marker--${level}`}
            style={slotStyle(config, m.slot, state.tavernSlots)}
          >
            {level === 'target' && <span className="marker__star">★</span>}
          </div>
        )
      })}
    </>
  )
}

/** Ventana transparente sobre el juego: aros en los esbirros de la tienda que importan. */
export function Markers() {
  const { update, markers } = useOverlayBridge()
  if (!markers) return null

  const state = update?.status === 'game' ? update.state : null

  if (markers.calibrating) {
    const count = state?.phase === 'recruit' && state.tavernSlots ? state.tavernSlots : CALIBRATION_SLOTS
    return (
      <div className="markers">
        {Array.from({ length: count }, (_, slot) => (
          <div key={slot} className="marker marker--calibrate" style={slotStyle(markers.config, slot, count)}>
            <span className="marker__slot">{slot + 1}</span>
          </div>
        ))}
      </div>
    )
  }

  // Solo durante el reclutamiento y sin pantallas de elección encima de la tienda.
  if (!state || state.phase !== 'recruit' || state.choosing) return null

  return (
    <div className="markers">
      <LiveMarkers state={state} config={markers.config} />
    </div>
  )
}
