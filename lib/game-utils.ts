import type { TowerType, EnemyType } from "./types"
import { TOWER_ELEMENT, ENEMY_ELEMENT, ELEMENT_COUNTERS } from "./constants"

export function getDamageMultiplier(towerType: TowerType, enemyType: EnemyType): number {
  const towerElement = TOWER_ELEMENT[towerType]
  const enemyElement = ENEMY_ELEMENT[enemyType]
  const counters = ELEMENT_COUNTERS[towerElement]

  if (counters.strong.includes(enemyElement)) {
    return 2.0
  } else if (counters.weak.includes(enemyElement)) {
    return 0.5
  }
  return 1.0
}

export function getElementSymbol(element: string): string {
  const symbols: Record<string, string> = {
    light: "☀",
    water: "💧",
    fire: "🔥",
    earth: "🌍",
    wind: "🌀",
    dark: "🌙",
  }
  return symbols[element] || "?"
}

export function getEnemyFace(type: EnemyType): string {
  const faces: Record<EnemyType, string> = {
    violence: "👊",
    patriarchy: "👔",
    irresponsibility: "😴",
    indifference: "😐",
    loose: "🎰",
    addiction: "🎮",
  }
  return faces[type]
}
