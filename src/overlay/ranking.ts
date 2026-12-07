import { COMPS, COMPS_BY_MINION, type Comp } from '../data/comps'

export interface CompMatch {
  comp: Comp
  keyOwned: number
}

/** Las composiciones a las que más se parece lo que ya tenés (tablero + mano). */
export function rankComps(ownedIds: string[], limit = 3): CompMatch[] {
  const owned = new Set(ownedIds)
  return COMPS.map((comp) => ({ comp, keyOwned: comp.key.filter((id) => owned.has(id)).length }))
    .filter((m) => m.keyOwned > 0)
    // Más cartas core primero; a igualdad, el comp con mejor tier (COMPS ya viene ordenado por tier).
    .sort((a, b) => b.keyOwned - a.keyOwned || a.comp.tier - b.comp.tier)
    .slice(0, limit)
}

/**
 * Qué tan importante es un esbirro de la tienda:
 * - target: es core de uno de los comps hacia los que vas;
 * - key: es core de algún comp;
 * - none: no aparece en ningún comp.
 */
export type MinionLevel = 'target' | 'key' | 'none'

export function minionLevel(cardId: string, targetComps: Set<string>): MinionLevel {
  const comps = COMPS_BY_MINION.get(cardId) ?? []
  if (comps.some((c) => targetComps.has(c.id))) return 'target'
  return comps.length ? 'key' : 'none'
}
