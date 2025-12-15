import type { Tower, Enemy, Projectile, Particle, TowerType } from "./types"
import {
  TOWER_INFO,
  ENEMY_INFO,
  CELL_SIZE,
  GRID_COLS,
  GRID_ROWS,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  BOSS_INFO,
} from "./constants"
import { getElementSymbol, getEnemyFace } from "./game-utils"

export function drawBackground(ctx: CanvasRenderingContext2D) {
  const bgGradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT)
  bgGradient.addColorStop(0, "#86EFAC")
  bgGradient.addColorStop(1, "#22C55E")
  ctx.fillStyle = bgGradient
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  // Draw grass pattern
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const isEven = (row + col) % 2 === 0
      if (isEven) {
        ctx.fillStyle = "rgba(255,255,255,0.1)"
        ctx.fillRect(col * CELL_SIZE, row * CELL_SIZE, CELL_SIZE, CELL_SIZE)
      }
    }
  }
}

export function drawHouseZone(ctx: CanvasRenderingContext2D) {
  const houseGradient = ctx.createLinearGradient(0, 0, CELL_SIZE * 2, 0)
  houseGradient.addColorStop(0, "#FEF3C7")
  houseGradient.addColorStop(1, "#FDE68A")
  ctx.fillStyle = houseGradient
  ctx.fillRect(0, 0, CELL_SIZE * 2, CANVAS_HEIGHT)

  ctx.strokeStyle = "#D97706"
  ctx.lineWidth = 4
  ctx.strokeRect(2, 2, CELL_SIZE * 2 - 4, CANVAS_HEIGHT - 4)

  ctx.font = "56px sans-serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText("🏠", CELL_SIZE, CANVAS_HEIGHT / 2)

  ctx.fillStyle = "#92400E"
  ctx.font = "bold 12px sans-serif"
  ctx.fillText("BAO VE", CELL_SIZE, CANVAS_HEIGHT / 2 + 50)
}

export function drawGrid(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = "rgba(0,0,0,0.08)"
  ctx.lineWidth = 1
  for (let i = 0; i <= GRID_COLS; i++) {
    ctx.beginPath()
    ctx.moveTo(i * CELL_SIZE, 0)
    ctx.lineTo(i * CELL_SIZE, CANVAS_HEIGHT)
    ctx.stroke()
  }
  for (let i = 0; i <= GRID_ROWS; i++) {
    ctx.beginPath()
    ctx.moveTo(0, i * CELL_SIZE)
    ctx.lineTo(CANVAS_WIDTH, i * CELL_SIZE)
    ctx.stroke()
  }
}

export function drawHighlightedCell(ctx: CanvasRenderingContext2D, cell: { col: number; row: number }) {
  ctx.fillStyle = "rgba(59, 130, 246, 0.4)"
  ctx.fillRect(cell.col * CELL_SIZE, cell.row * CELL_SIZE, CELL_SIZE, CELL_SIZE)
  ctx.strokeStyle = "#3B82F6"
  ctx.lineWidth = 3
  ctx.setLineDash([5, 5])
  ctx.strokeRect(cell.col * CELL_SIZE + 2, cell.row * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4)
  ctx.setLineDash([])
}

export function drawTower(ctx: CanvasRenderingContext2D, tower: Tower, time: number) {
  const info = TOWER_INFO[tower.type]
  const x = tower.x
  const y = tower.y

  // Glow effect
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, 35)
  gradient.addColorStop(0, `${info.color}40`)
  gradient.addColorStop(1, "transparent")
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(x, y, 35, 0, Math.PI * 2)
  ctx.fill()

  // Base platform
  ctx.fillStyle = "#4B5563"
  ctx.beginPath()
  ctx.ellipse(x, y + 15, 22, 8, 0, 0, Math.PI * 2)
  ctx.fill()

  // Tower body - hexagonal shape
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tower.angle)

  // Main body
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI * 2) / 6 - Math.PI / 2
    const px = Math.cos(angle) * 20
    const py = Math.sin(angle) * 20
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()

  const bodyGradient = ctx.createLinearGradient(-20, -20, 20, 20)
  bodyGradient.addColorStop(0, info.secondaryColor)
  bodyGradient.addColorStop(1, info.color)
  ctx.fillStyle = bodyGradient
  ctx.fill()
  ctx.strokeStyle = "#fff"
  ctx.lineWidth = 2
  ctx.stroke()

  // Inner circle
  ctx.beginPath()
  ctx.arc(0, 0, 12, 0, Math.PI * 2)
  ctx.fillStyle = info.color
  ctx.fill()
  ctx.strokeStyle = "#fff"
  ctx.lineWidth = 1.5
  ctx.stroke()

  // Element symbol
  ctx.fillStyle = "#fff"
  ctx.font = "bold 14px sans-serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText(getElementSymbol(info.element), 0, 0)

  ctx.restore()

  const hpPercent = tower.hp / tower.maxHp
  const barWidth = 40
  const barHeight = 5

  // Bar background
  ctx.fillStyle = "#1F2937"
  ctx.beginPath()
  ctx.roundRect(x - barWidth / 2 - 1, y + 25, barWidth + 2, barHeight + 2, 2)
  ctx.fill()

  // HP fill - mau do sang xanh
  const hpColor = hpPercent > 0.5 ? "#22C55E" : hpPercent > 0.25 ? "#F59E0B" : "#EF4444"
  ctx.fillStyle = hpColor
  ctx.fillRect(x - barWidth / 2, y + 26, barWidth * hpPercent, barHeight)
}

export function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy, time: number) {
  const isBoss = enemy.isBoss
  const isElite = enemy.isElite && !isBoss
  const info = isBoss ? BOSS_INFO : ENEMY_INFO[enemy.type]
  const x = enemy.x
  const y = enemy.y
  const wobble = Math.sin(time / 100 + enemy.id) * 2
  const size = isBoss ? 4 : isElite ? 1.5 : 1

  // Shadow - lon hon cho boss
  ctx.fillStyle = "rgba(0,0,0,0.3)"
  ctx.beginPath()
  ctx.ellipse(x, y + 25 * size, 25 * size, 10 * size, 0, 0, Math.PI * 2)
  ctx.fill()

  // Body
  ctx.save()
  ctx.translate(x, y + wobble)

  if (isBoss) {
    // Glow effect cho boss - lon hon
    const bossGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, 120)
    bossGlow.addColorStop(0, `${BOSS_INFO.color}60`)
    bossGlow.addColorStop(1, "transparent")
    ctx.fillStyle = bossGlow
    ctx.beginPath()
    ctx.arc(0, 0, 120, 0, Math.PI * 2)
    ctx.fill()

    ctx.beginPath()
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI * 2) / 6
      const px = Math.cos(angle) * 90
      const py = Math.sin(angle) * 90
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()

    const bossGradient = ctx.createRadialGradient(-10, -10, 0, 0, 0, 100)
    bossGradient.addColorStop(0, BOSS_INFO.secondaryColor)
    bossGradient.addColorStop(1, BOSS_INFO.color)
    ctx.fillStyle = bossGradient
    ctx.fill()
    ctx.strokeStyle = "#FFD700"
    ctx.lineWidth = 5
    ctx.stroke()

    // Crown icon cho boss - lon hon
    ctx.fillStyle = "#FFD700"
    ctx.font = "bold 48px sans-serif"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText("👑", 0, -100)

    // Skull face - lon hon
    ctx.fillStyle = "#fff"
    ctx.font = "64px sans-serif"
    ctx.fillText("💀", 0, 0)

    // Text "BOSS"
    ctx.fillStyle = "#FFD700"
    ctx.font = "bold 18px sans-serif"
    ctx.fillText("BOSS", 0, 110)
  } else {
    if (isElite) {
      const eliteGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, 50)
      eliteGlow.addColorStop(0, "#FFD70060")
      eliteGlow.addColorStop(1, "transparent")
      ctx.fillStyle = eliteGlow
      ctx.beginPath()
      ctx.arc(0, 0, 50, 0, Math.PI * 2)
      ctx.fill()
    }

    const bodyGradient = ctx.createRadialGradient(-5, -5, 0, 0, 0, 25 * size)
    bodyGradient.addColorStop(0, info.secondaryColor)
    bodyGradient.addColorStop(1, info.color)

    ctx.beginPath()
    ctx.roundRect(-18 * size, -18 * size, 36 * size, 36 * size, 8 * size)
    ctx.fillStyle = bodyGradient
    ctx.fill()

    ctx.strokeStyle = isElite ? "#FFD700" : "#000"
    ctx.lineWidth = isElite ? 3 : 2
    ctx.stroke()

    // Face
    ctx.fillStyle = "#fff"
    ctx.font = `${20 * size}px sans-serif`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(getEnemyFace(enemy.type), 0, 0)

    if (isElite) {
      ctx.fillStyle = "#FFD700"
      ctx.font = `${16 * size}px sans-serif`
      ctx.fillText("👑", 0, -25 * size)
    }
  }

  ctx.restore()

  // HP bar - lon hon cho boss
  const hpPercent = enemy.hp / enemy.maxHp
  const barWidth = isBoss ? 140 : 36
  const barHeight = isBoss ? 12 : 5

  ctx.fillStyle = "#1F2937"
  ctx.beginPath()
  ctx.roundRect(x - barWidth / 2 - 1, y - (isBoss ? 125 : 30) - 1, barWidth + 2, barHeight + 2, 2)
  ctx.fill()

  ctx.fillStyle = "#EF4444"
  ctx.fillRect(x - barWidth / 2, y - (isBoss ? 125 : 30), barWidth, barHeight)

  const hpGradient = ctx.createLinearGradient(x - barWidth / 2, 0, x - barWidth / 2 + barWidth * hpPercent, 0)
  hpGradient.addColorStop(0, isBoss ? "#FFD700" : "#22C55E")
  hpGradient.addColorStop(1, isBoss ? "#F59E0B" : "#16A34A")
  ctx.fillStyle = hpGradient
  ctx.fillRect(x - barWidth / 2, y - (isBoss ? 125 : 30), barWidth * hpPercent, barHeight)

  // Element indicator (khong hien thi cho boss vi mien thuoc tinh)
  if (!isBoss) {
    ctx.fillStyle = info.color
    ctx.beginPath()
    ctx.arc(x + 20, y - 25, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = "#fff"
    ctx.lineWidth = 1
    ctx.stroke()
  } else {
    // Hien thi bieu tuong mien thuoc tinh
    ctx.fillStyle = "#FFD700"
    ctx.font = "24px sans-serif"
    ctx.textAlign = "center"
    ctx.fillText("🛡️", x + 70, y - 95)
  }
}

export function drawProjectile(ctx: CanvasRenderingContext2D, proj: Projectile) {
  const info =
    proj.type === "elite"
      ? { color: "#EF4444", secondaryColor: "#DC2626" } // Red color for elite projectiles
      : TOWER_INFO[proj.type]

  // Trail effect - longer for piercing projectiles
  if (proj.trail.length > 1) {
    ctx.beginPath()
    ctx.moveTo(proj.trail[0].x, proj.trail[0].y)
    for (let i = 1; i < proj.trail.length; i++) {
      ctx.lineTo(proj.trail[i].x, proj.trail[i].y)
    }
    ctx.strokeStyle = `${info.color}80`
    ctx.lineWidth = 6
    ctx.lineCap = "round"
    ctx.stroke()
  }

  // Main projectile - larger and more visible
  const gradient = ctx.createRadialGradient(proj.x, proj.y, 0, proj.x, proj.y, 12)
  gradient.addColorStop(0, "#fff")
  gradient.addColorStop(0.3, info.secondaryColor)
  gradient.addColorStop(1, info.color)

  ctx.beginPath()
  ctx.arc(proj.x, proj.y, 10, 0, Math.PI * 2)
  ctx.fillStyle = gradient
  ctx.fill()

  // Glow
  ctx.beginPath()
  ctx.arc(proj.x, proj.y, 16, 0, Math.PI * 2)
  ctx.fillStyle = `${info.color}50`
  ctx.fill()
}

export function drawParticle(ctx: CanvasRenderingContext2D, particle: Particle) {
  const alpha = particle.life / particle.maxLife
  ctx.globalAlpha = alpha
  ctx.fillStyle = particle.color
  ctx.beginPath()
  ctx.arc(particle.x, particle.y, particle.size * alpha, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}

export function drawDragPreview(ctx: CanvasRenderingContext2D, type: TowerType, x: number, y: number) {
  const info = TOWER_INFO[type]

  // Glow effect
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, 40)
  gradient.addColorStop(0, `${info.color}60`)
  gradient.addColorStop(1, "transparent")
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(x, y, 40, 0, Math.PI * 2)
  ctx.fill()

  // Icon background
  ctx.beginPath()
  ctx.arc(x, y, 25, 0, Math.PI * 2)
  const bgGradient = ctx.createLinearGradient(x - 25, y - 25, x + 25, y + 25)
  bgGradient.addColorStop(0, info.secondaryColor)
  bgGradient.addColorStop(1, info.color)
  ctx.fillStyle = bgGradient
  ctx.fill()
  ctx.strokeStyle = "#fff"
  ctx.lineWidth = 3
  ctx.stroke()

  // Element symbol
  ctx.fillStyle = "#fff"
  ctx.font = "bold 24px sans-serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText(getElementSymbol(info.element), x, y)
}
