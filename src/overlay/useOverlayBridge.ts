import { useEffect, useState } from 'react'
import { bridge, type BgUpdate, type MarkerSettings } from './bridge'

/** Fuera de Electron (abriendo overlay.html en el navegador) mostramos una taberna de ejemplo. */
export const DEMO_UPDATE: BgUpdate = {
  status: 'game',
  state: {
    phase: 'recruit',
    turn: 9,
    tavern: ['BG36_367', 'BG31_803', 'BG36_506', 'BG32_236', 'BG_LOE_077'].map((cardId, slot) => ({
      entityId: slot,
      cardId,
      golden: false,
      slot,
    })),
    tavernSlots: 6,
    choosing: false,
    board: ['BG33_823', 'BG33_825', 'BG36_851'].map((cardId, i) => ({ entityId: 100 + i, cardId, golden: false })),
    hand: [],
  },
}

export const DEMO_MARKERS: MarkerSettings = {
  config: { centerX: 960, y: 405, spacing: 139, width: 128, height: 164 },
  calibrating: false,
}

/** Estado de la partida y configuración de las marcas que manda el proceso principal. */
export function useOverlayBridge() {
  const api = bridge()
  const [update, setUpdate] = useState<BgUpdate | null>(api ? null : DEMO_UPDATE)
  const [markers, setMarkers] = useState<MarkerSettings | null>(api ? null : DEMO_MARKERS)

  useEffect(() => {
    if (!api) return
    const offUpdate = api.onUpdate(setUpdate)
    const offMarkers = api.onMarkerSettings(setMarkers)
    // Recién con las suscripciones hechas pedimos el último estado.
    api.ready()
    return () => {
      offUpdate()
      offMarkers()
    }
  }, [api])

  return { api, update, markers }
}
