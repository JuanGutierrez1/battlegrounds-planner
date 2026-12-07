/** Tipos de lo que expone electron/preload.cjs como window.bgOverlay. */

export interface LogMinion {
  entityId: number
  cardId: string
  golden: boolean
}

export interface TavernMinion extends LogMinion {
  /** Lugar en la fila de la tienda (0 = el de más a la izquierda), contando hechizos. */
  slot: number
}

export interface BgState {
  phase: 'recruit' | 'combat'
  tavern: TavernMinion[]
  /** Lugares ocupados en la tienda: esbirros + hechizos de taberna. */
  tavernSlots: number
  /** Hay una pantalla de elección (descubrir, etc.) tapando la tienda. */
  choosing: boolean
  board: LogMinion[]
  hand: LogMinion[]
  /** Turno según el juego: cuenta reclutamiento y combate por separado. */
  turn: number
}

export type BgUpdate =
  | { status: 'no-install' | 'no-log-config' | 'waiting' }
  | { status: 'game'; state: BgState }

/** Posición de los aros sobre la tienda, en píxeles reales de pantalla. */
export interface MarkerConfig {
  centerX: number
  y: number
  spacing: number
  width: number
  height: number
}

export interface MarkerSettings {
  config: MarkerConfig
  /** Mientras se calibra, se muestran aros en todos los lugares de la tienda. */
  calibrating: boolean
}

/** Cambios a las marcas: valores sueltos, entrar/salir de calibración o volver a los valores por defecto. */
export interface MarkerSettingsChange {
  config?: Partial<MarkerConfig>
  calibrating?: boolean
  reset?: boolean
}

interface OverlayBridge {
  onUpdate: (callback: (update: BgUpdate) => void) => () => void
  onMarkerSettings: (callback: (settings: MarkerSettings) => void) => () => void
  ready: () => void
  setMarkerSettings: (change: MarkerSettingsChange) => void
  enableLogConfig: () => Promise<void>
  close: () => void
}

declare global {
  interface Window {
    /** Solo existe dentro de Electron. */
    bgOverlay?: OverlayBridge
  }
}

export const bridge = () => window.bgOverlay
