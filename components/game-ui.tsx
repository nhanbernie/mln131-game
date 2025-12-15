"use client"

import type React from "react"
import { useToast } from "@/hooks/use-toast"
import { CustomToast } from "./custom-toasts"
import {
  StatsBar,
  CountdownOverlay,
  TowerSelection,
  MenuOverlay,
  QuizOverlay,
  GameOverOverlay,
  UpgradeModal,
} from "./game-ui-parts"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { HelpCircle, X, Target, Zap, Sparkles, Shield } from "lucide-react"
import { getElementSymbol } from "@/lib/game-utils"

import { useRef, useEffect, useState, useCallback } from "react"
import { createPortal } from "react-dom"
import type {
  Tower,
  Enemy,
  Projectile,
  Particle,
  TowerType,
  EnemyType,
  Question,
  GameState,
  WaveInfo,
} from "@/lib/types"
import {
  TOWER_INFO,
  ENEMY_INFO,
  CELL_SIZE,
  GRID_COLS,
  GRID_ROWS,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  WAVE_DURATION,
  TOWER_HP,
  BOSS_INFO,
  ELITE_SPAWN_CHANCE,
  ELITE_HP_MULTIPLIER,
  ELITE_DAMAGE_MULTIPLIER,
  UPGRADE_COST,
  HEAL_BASE_COST,
  HEAL_AMOUNT,
  COINS_PER_ELITE,
  COINS_PER_WAVE,
} from "@/lib/constants"
import {
  drawBackground,
  drawHouseZone,
  drawGrid,
  drawHighlightedCell,
  drawTower,
  drawEnemy,
  drawProjectile,
  drawParticle,
  drawDragPreview,
} from "@/lib/canvas-renderer"
import { getDamageMultiplier } from "@/lib/game-utils"
import questionsData from "@/data/questions.json"

const QUESTIONS: Question[] = questionsData.map((q: any) => ({
  question: q.content,
  options: q.options,
  correct: q.correct_answer.charCodeAt(0) - 65, // Convert 'A' -> 0, 'B' -> 1, etc.
}))

export function FamilyTowerDefenseGame() {
  const { toast } = useToast()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [gameState, setGameState] = useState<GameState>("menu")
  const [happiness, setHappiness] = useState(100)
  const [score, setScore] = useState(0)
  const [coins, setCoins] = useState(0)
  const [towers, setTowers] = useState<Tower[]>([])
  const [enemies, setEnemies] = useState<Enemy[]>([])
  const [projectiles, setProjectiles] = useState<Projectile[]>([])
  const [particles, setParticles] = useState<Particle[]>([])
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null)
  const [pendingTower, setPendingTower] = useState<{ type: TowerType; col: number; row: number } | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const [hoveredCell, setHoveredCell] = useState<{ col: number; row: number } | null>(null)
  const [draggingTower, setDraggingTower] = useState<TowerType | null>(null)
  const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null)
  const [showInstructions, setShowInstructions] = useState(false)
  const [countdown, setCountdown] = useState(3)

  const [currentWave, setCurrentWave] = useState(1)
  const [waveTimeRemaining, setWaveTimeRemaining] = useState(WAVE_DURATION)
  const [enemiesKilledThisWave, setEnemiesKilledThisWave] = useState(0)
  const [bossSpawned, setBossSpawned] = useState(false)
  const [bossKilled, setBossKilled] = useState(false)

  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false)
  const [selectedTowerForUpgrade, setSelectedTowerForUpgrade] = useState<Tower | null>(null)

  const [answerPenaltyUntil, setAnswerPenaltyUntil] = useState(0)
  const [hoveredTower, setHoveredTower] = useState<Tower | null>(null)

  const nextTowerId = useRef(1)
  const nextEnemyId = useRef(1)
  const nextProjectileId = useRef(1)
  const nextParticleId = useRef(1)
  const lastSpawnTime = useRef(0)
  const waveStartTime = useRef(0)
  const usedQuestions = useRef<Set<number>>(new Set())

  const startGame = useCallback(() => {
    setGameState("countdown")
    setCountdown(3)
    setHappiness(100)
    setScore(0)
    setCoins(0)
    setTowers([])
    setEnemies([])
    setProjectiles([])
    setParticles([])
    setCooldown(0)
    setCurrentWave(1)
    setWaveTimeRemaining(WAVE_DURATION)
    setEnemiesKilledThisWave(0)
    setBossSpawned(false)
    setBossKilled(false)
    setAnswerPenaltyUntil(0)
    nextTowerId.current = 1
    nextEnemyId.current = 1
    nextProjectileId.current = 1
    nextParticleId.current = 1
    lastSpawnTime.current = 0
    waveStartTime.current = 0
    usedQuestions.current.clear()
    // also trigger centered portal countdown as a fallback so it appears above everything
    triggerCenterCountdown()
  }, [])

  const [centerCountdownVisible, setCenterCountdownVisible] = useState(false)
  const [centerCountdownValue, setCenterCountdownValue] = useState(3)

  const triggerCenterCountdown = useCallback(() => {
    setCenterCountdownValue(3)
    setCenterCountdownVisible(true)
    const t1 = setTimeout(() => setCenterCountdownValue(2), 1000)
    const t2 = setTimeout(() => setCenterCountdownValue(1), 2000)
    const t3 = setTimeout(() => setCenterCountdownVisible(false), 3000)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
  }, [])

  useEffect(() => {
    if (gameState === "countdown") {
      if (countdown > 0) {
        const timer = setTimeout(() => {
          setCountdown((prev) => prev - 1)
        }, 1000)
        return () => clearTimeout(timer)
      } else {
        setGameState("playing")
        waveStartTime.current = Date.now()
      }
    }
  }, [gameState, countdown])

  const spawnEnemy = useCallback(() => {
    const row = Math.floor(Math.random() * GRID_ROWS)
    const types = Object.keys(ENEMY_INFO) as EnemyType[]
    const type = types[Math.floor(Math.random() * types.length)]
    const info = ENEMY_INFO[type]

    const isElite = Math.random() < ELITE_SPAWN_CHANCE

    // HP multiplier: normal x4 per wave, elite x5 per wave
    const baseHpMultiplier = Math.pow(4, currentWave - 1)
    const eliteHpMultiplier = Math.pow(5, currentWave - 1)
    const hpMultiplier = isElite ? eliteHpMultiplier : baseHpMultiplier

    // Speed increases 10% per wave for all enemies
    const speedMultiplier = Math.pow(1.1, currentWave - 1)

    const enemy: Enemy = {
      id: nextEnemyId.current++,
      type,
      x: CANVAS_WIDTH - CELL_SIZE / 2,
      y: row * CELL_SIZE + CELL_SIZE / 2,
      row,
      hp: info.hp * hpMultiplier * (isElite ? ELITE_HP_MULTIPLIER : 1),
      maxHp: info.hp * hpMultiplier * (isElite ? ELITE_HP_MULTIPLIER : 1),
      speed: info.speed * speedMultiplier,
      damage: info.damage * (1 + (currentWave - 1) * 0.15) * (isElite ? ELITE_DAMAGE_MULTIPLIER : 1),
      animFrame: 0,
      affectedRows: [row],
      isElite,
      lastShot: 0,
    }
    setEnemies((prev) => [...prev, enemy])
  }, [currentWave])

  const spawnBoss = useCallback(() => {
    const row = Math.floor(GRID_ROWS / 2)

    const bossHpMultiplier = Math.pow(5, currentWave - 1)
    const speedMultiplier = Math.pow(1.1, currentWave - 1)

    const boss: Enemy = {
      id: nextEnemyId.current++,
      type: "violence",
      x: CANVAS_WIDTH - CELL_SIZE / 2,
      y: row * CELL_SIZE + CELL_SIZE / 2,
      row,
      hp: BOSS_INFO.hp * bossHpMultiplier,
      maxHp: BOSS_INFO.hp * bossHpMultiplier,
      speed: BOSS_INFO.speed * speedMultiplier,
      damage: BOSS_INFO.damage * (1 + (currentWave - 1) * 0.15),
      animFrame: 0,
      isBoss: true,
      attackCooldown: 0,
      affectedRows: [row - 1, row, row + 1].filter((r) => r >= 0 && r < GRID_ROWS),
    }
    setEnemies((prev) => [...prev, boss])
    setBossSpawned(true)

    toast({
      title: "",
      description: "",
      duration: 3000,
      className: "p-0 border-0 bg-transparent shadow-none",
      action: <CustomToast type="boss" title="BOSS XUẤT HIỆN!" />,
    })
  }, [currentWave, toast])

  useEffect(() => {
    if (gameState !== "playing") return

    const timerInterval = setInterval(() => {
      const now = Date.now()
      const elapsed = Math.floor((now - waveStartTime.current) / 1000)
      const remaining = WAVE_DURATION - elapsed
      setWaveTimeRemaining(Math.max(0, remaining))
    }, 1000)

    const now = Date.now()
    const elapsed = Math.floor((now - waveStartTime.current) / 1000)
    const remaining = WAVE_DURATION - elapsed

    setWaveTimeRemaining(Math.max(0, remaining))

    if (remaining <= 0 && !bossSpawned) {
      spawnBoss()
    }

    if (bossSpawned && bossKilled && enemies.length === 0) {
      setCoins((c) => c + COINS_PER_WAVE)
      toast({
        title: "",
        description: "",
        duration: 2000,
        className: "p-0 border-0 bg-transparent shadow-none",
        action: <CustomToast type="success" title={`+${COINS_PER_WAVE} xu!`} />,
      })
      setCurrentWave((prev) => prev + 1)
      setWaveTimeRemaining(WAVE_DURATION)
      setBossSpawned(false)
      setBossKilled(false)
      setEnemiesKilledThisWave(0)
      waveStartTime.current = Date.now()
      return () => clearInterval(timerInterval)
    }

    const spawnInterval = Math.max(500 - currentWave * 30, 200)
    if (!bossSpawned && now - lastSpawnTime.current > spawnInterval) {
      spawnEnemy()
      lastSpawnTime.current = now
    }

    return () => clearInterval(timerInterval)
  }, [gameState, currentWave, bossSpawned, bossKilled, enemies.length, spawnEnemy, spawnBoss, toast])

  useEffect(() => {
    if (gameState !== "playing") return

    const interval = setInterval(() => {
      const now = Date.now()

      // Enemy movement and collision
      setEnemies((prev) =>
        prev
          .map((enemy) => {
            let newX = enemy.x - enemy.speed
            let attackingTower = false

            // Check if enemy should stop to attack tower
            towers.forEach((tower) => {
              const dist = Math.sqrt(Math.pow(tower.x - enemy.x, 2) + Math.pow(tower.y - enemy.y, 2))
              const attackRange = enemy.isBoss ? BOSS_INFO.attackRange : 50
              if (dist < attackRange && enemy.affectedRows?.includes(tower.row)) {
                attackingTower = true
              }
            })

            // Elite enemies also check for towers in front of them on same row
            if (enemy.isElite && !attackingTower) {
              const towersInFront = towers.filter((t) => {
                const rowDiff = Math.abs(t.row - enemy.row)
                return t.x < enemy.x && rowDiff <= 1
              })
              if (towersInFront.length > 0) {
                const closest = towersInFront.reduce((a, b) =>
                  Math.abs(a.x - enemy.x) < Math.abs(b.x - enemy.x) ? a : b,
                )
                const dist = Math.abs(closest.x - enemy.x)
                if (dist < 50) {
                  attackingTower = true
                }
              }
            }

            if (attackingTower) {
              newX = enemy.x
            }

            // Check if enemy reached the base
            if (newX < CELL_SIZE * 2) {
              if (enemy.isBoss) {
                // Boss vào nhà = game over ngay lập tức
                setGameState("gameover")
                setHappiness(0)
                return null
              }
              // Enemy thường thì gây damage bình thường
              setHappiness((h) => Math.max(0, h - enemy.damage))
              return null
            }
            return { ...enemy, x: newX }
          })
          .filter((e): e is Enemy => e !== null),
      )

      // Tower damage from enemies and tower shooting
      setTowers((prevTowers) => {
        const updatedTowers = prevTowers.map((tower) => {
          let newHp = tower.hp

          // Enemies attack towers
          enemies.forEach((enemy) => {
            const dist = Math.sqrt(Math.pow(tower.x - enemy.x, 2) + Math.pow(tower.y - enemy.y, 2))
            const attackRange = enemy.isBoss ? BOSS_INFO.attackRange : 50
            const canAttack = dist < attackRange && enemy.affectedRows?.includes(tower.row)

            if (canAttack) {
              if (!enemy.attackCooldown || now - enemy.attackCooldown > (enemy.isBoss ? 2000 : 1000)) {
                newHp -= enemy.damage
                enemy.attackCooldown = now

                // Create damage particles
                for (let i = 0; i < 5; i++) {
                  const angle = Math.random() * Math.PI * 2
                  const speed = Math.random() * 2 + 1
                  const particle: Particle = {
                    id: nextParticleId.current++,
                    x: tower.x,
                    y: tower.y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    life: 20,
                    maxLife: 20,
                    color: "#ff6b6b",
                    size: 3,
                  }
                  setParticles((p) => [...p, particle])
                }
              }
            }
          })

          // Tower shooting at enemies
          if (now - tower.lastShot > tower.fireRate) {
            // Find enemies in the same row (straight line)
            const enemiesInLane = enemies.filter((e) => {
              if (e.isBoss) {
                return Math.abs(e.row - tower.row) <= 1
              }
              return e.row === tower.row
            })

            if (enemiesInLane.length > 0) {
              // Find closest enemy (can be in front or behind)
              const target = enemiesInLane.reduce((closest, enemy) => {
                const closestDist = Math.abs(tower.x - closest.x)
                const enemyDist = Math.abs(tower.x - enemy.x)
                return enemyDist < closestDist ? enemy : closest
              })

              // Determine shooting direction: forward (right) or backward (left)
              const direction = target.x > tower.x ? 1 : -1

              const proj: Projectile = {
                id: nextProjectileId.current++,
                x: tower.x,
                y: tower.y,
                dirX: direction, // Shoot straight left or right
                dirY: 0, // No vertical movement
                damage: tower.damage,
                type: tower.type,
                speed: 8,
                trail: [{ x: tower.x, y: tower.y }],
                row: tower.row,
                hitEnemies: new Set(),
              }
              setProjectiles((p) => [...p, proj])
              const angle = direction > 0 ? 0 : Math.PI // Point right or left
              return { ...tower, lastShot: now, angle: angle, hp: newHp }
            }
          }

          return { ...tower, hp: newHp }
        })

        // Remove destroyed towers
        const destroyedCount = prevTowers.length - updatedTowers.filter((t) => t.hp > 0).length
        if (destroyedCount > 0) {
          toast({
            title: "",
            description: "",
            duration: 2000,
            className: "p-0 border-0 bg-transparent shadow-none",
            action: <CustomToast type="error" title={`${destroyedCount} trụ bị phá hủy!`} />,
          })
        }

        return updatedTowers.filter((tower) => tower.hp > 0)
      })

      // Elite enemy shooting
      enemies.forEach((enemy) => {
        if (!enemy.isElite) return
        if (!enemy.lastShot || now - enemy.lastShot > 2000) {
          // Find closest tower in front
          const towersInFront = towers.filter((t) => {
            const rowDiff = Math.abs(t.row - enemy.row)
            return t.x < enemy.x && rowDiff <= 1
          })

          if (towersInFront.length > 0) {
            const closest = towersInFront.reduce((a, b) => (Math.abs(a.x - enemy.x) < Math.abs(b.x - enemy.x) ? a : b))

            const dx = closest.x - enemy.x
            const dy = closest.y - enemy.y
            const dist = Math.sqrt(dx * dx + dy * dy)

            const proj: Projectile = {
              id: nextProjectileId.current++,
              x: enemy.x,
              y: enemy.y,
              dirX: dx / dist,
              dirY: dy / dist,
              damage: enemy.damage * 0.5,
              type: "elite", // Changed from enemy.type to 'elite'
              speed: 6,
              trail: [{ x: enemy.x, y: enemy.y }],
              row: enemy.row,
              hitEnemies: new Set(),
            }
            setProjectiles((p) => [...p, proj])
            enemy.lastShot = now
          }
        }
      })

      // Projectile movement and collision
      setProjectiles((prev) => {
        const moved = prev
          .map((p) => ({
            ...p,
            x: p.x + p.dirX * p.speed,
            y: p.y + p.dirY * p.speed,
            trail: [...p.trail.slice(-5), { x: p.x, y: p.y }],
          }))
          .filter((p) => p.x > 0 && p.x < CANVAS_WIDTH && p.y > 0 && p.y < CANVAS_HEIGHT)

        let remaining = [...moved]

        // Tower projectiles hit enemies
        setEnemies((prevEnemies) => {
          let killedCount = 0
          let eliteKilled = 0
          const updated = prevEnemies
            .map((enemy) => {
              let newHp = enemy.hp
              
              // Find first projectile that can hit this enemy
              for (let i = 0; i < remaining.length; i++) {
                const proj = remaining[i]
                
                // Skip elite projectiles (they target towers)
                if (proj.type === "elite") continue

                // Skip if already marked for removal
                if ((proj as any).shouldRemove) continue

                if (!enemy.isBoss && proj.row !== enemy.row) continue
                if (enemy.isBoss) {
                  const rowDiff = Math.abs(proj.row - enemy.row)
                  if (rowDiff > 1) continue
                }

                const collisionRange = enemy.isBoss ? 80 : 30
                const dist = Math.sqrt(Math.pow(proj.x - enemy.x, 2) + Math.pow(proj.y - enemy.y, 2))
                if (dist < collisionRange) {
                  let damage = proj.damage
                  if (!enemy.isBoss) {
                    const multiplier = getDamageMultiplier(proj.type as TowerType, enemy.type)
                    damage *= multiplier
                  }
                  newHp -= damage
                  ;(proj as any).shouldRemove = true

                  for (let j = 0; j < 8; j++) {
                    const angle = Math.random() * Math.PI * 2
                    const speed = Math.random() * 3 + 1
                    const particle: Particle = {
                      id: nextParticleId.current++,
                      x: enemy.x,
                      y: enemy.y,
                      vx: Math.cos(angle) * speed,
                      vy: Math.sin(angle) * speed,
                      life: 30,
                      maxLife: 30,
                      color: TOWER_INFO[proj.type as TowerType].color,
                      size: 4,
                    }
                    setParticles((p) => [...p, particle])
                  }
                  
                  // Stop after first hit - projectile is consumed
                  break
                }
              }

              if (newHp <= 0) {
                killedCount++
                if (enemy.isBoss) {
                  setBossKilled(true)
                }
                if (enemy.isElite) {
                  eliteKilled++
                }
                setScore((s) => s + (enemy.isBoss ? 100 : enemy.isElite ? 25 : 10))
                return null
              }
              return { ...enemy, hp: newHp }
            })
            .filter((e): e is Enemy => e !== null)

          if (killedCount > 0) {
            setEnemiesKilledThisWave((prev) => prev + killedCount)
          }

          if (eliteKilled > 0) {
            setCoins((c) => c + eliteKilled * COINS_PER_ELITE)
            toast({
              title: "",
              description: "",
              duration: 2000,
              className: "p-0 border-0 bg-transparent shadow-none",
              action: <CustomToast type="success" title={`+${eliteKilled * COINS_PER_ELITE} xu!`} />,
            })
          }

          return updated
        })

        // Elite projectiles hit towers
        setTowers((prevTowers) => {
          return prevTowers.map((tower) => {
            let newHp = tower.hp
            remaining.forEach((proj) => {
              // Only process elite projectiles (dirX < 0)
              if (proj.type !== "elite") return

              const dist = Math.sqrt(Math.pow(proj.x - tower.x, 2) + Math.pow(proj.y - tower.y, 2))
              if (dist < 30) {
                newHp -= proj.damage
                  ; (proj as any).shouldRemove = true

                // Create hit particles
                for (let i = 0; i < 6; i++) {
                  const angle = Math.random() * Math.PI * 2
                  const speed = Math.random() * 2 + 1
                  const particle: Particle = {
                    id: nextParticleId.current++,
                    x: tower.x,
                    y: tower.y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    life: 25,
                    maxLife: 25,
                    color: "#ff4444",
                    size: 3,
                  }
                  setParticles((p) => [...p, particle])
                }
              }
            })
            return { ...tower, hp: newHp }
          })
        })

        return remaining.filter((p) => !(p as any).shouldRemove)
      })

      // Update particles
      setParticles((prev) =>
        prev
          .map((p) => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            life: p.life - 1,
          }))
          .filter((p) => p.life > 0),
      )
    }, 1000 / 60)

    return () => clearInterval(interval)
  }, [gameState, towers, enemies, projectiles, particles, hoveredCell, gameState, draggingTower, dragPosition])

  useEffect(() => {
    if (happiness <= 0) {
      setGameState("gameover")
    }
  }, [happiness])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    drawBackground(ctx)
    drawHouseZone(ctx)
    drawGrid(ctx)

    if (hoveredCell && gameState === "playing" && draggingTower) {
      drawHighlightedCell(ctx, hoveredCell)
    }

    const now = Date.now()
    towers.forEach((tower) => drawTower(ctx, tower, now))
    enemies.forEach((enemy) => drawEnemy(ctx, enemy, now))
    projectiles.forEach((proj) => drawProjectile(ctx, proj))
    particles.forEach((particle) => drawParticle(ctx, particle))

    if (dragPosition && draggingTower) {
      drawDragPreview(ctx, draggingTower, dragPosition.x, dragPosition.y)
    }
  }, [towers, enemies, projectiles, particles, hoveredCell, gameState, draggingTower, dragPosition])

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, type: TowerType) => {
    if (cooldown > 0 || Date.now() < answerPenaltyUntil) {
      e.preventDefault()
      return
    }
    e.dataTransfer.effectAllowed = "move"
    e.dataTransfer.setData("towerType", type)
    setDraggingTower(type)
  }

  const handleDragEnd = () => {
    setDraggingTower(null)
    setDragPosition(null)
  }

  const handleCanvasDragOver = (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const col = Math.floor(x / CELL_SIZE)
    const row = Math.floor(y / CELL_SIZE)

    setDragPosition({ x, y })

    if (col >= 2 && col < GRID_COLS && row >= 0 && row < GRID_ROWS) {
      setHoveredCell({ col, row })
    } else {
      setHoveredCell(null)
    }
  }

  const handleCanvasDrop = (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault()

    if (Date.now() < answerPenaltyUntil) {
      toast({
        title: "",
        description: "",
        duration: 2000,
        className: "p-0 border-0 bg-transparent shadow-none",
        action: <CustomToast type="error" title="Chưa thể đặt tháp!" />,
      })
      setDraggingTower(null)
      setDragPosition(null)
      setHoveredCell(null)
      return
    }

    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const col = Math.floor(x / CELL_SIZE)
    const row = Math.floor(y / CELL_SIZE)

    if (col < 2 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) {
      setDraggingTower(null)
      setDragPosition(null)
      setHoveredCell(null)
      return
    }

    const occupied = towers.some((t) => t.col === col && t.row === row)
    if (occupied) {
      setDraggingTower(null)
      setDragPosition(null)
      setHoveredCell(null)
      return
    }

    const type = e.dataTransfer.getData("towerType") as TowerType
    if (!type) {
      setDraggingTower(null)
      setDragPosition(null)
      setHoveredCell(null)
      return
    }

    const question = getRandomQuestion()
    setCurrentQuestion(question)
    setPendingTower({ type, col, row })
    setGameState("quiz")
    setDraggingTower(null)
    setDragPosition(null)
    setHoveredCell(null)
  }

  const getRandomQuestion = useCallback(() => {
    const availableQuestions = QUESTIONS.filter((_, idx) => !usedQuestions.current.has(idx))
    if (availableQuestions.length === 0) {
      usedQuestions.current.clear()
      return QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)]
    }
    const randomIndex = Math.floor(Math.random() * availableQuestions.length)
    const selectedQuestion = availableQuestions[randomIndex]
    const originalIndex = QUESTIONS.indexOf(selectedQuestion)
    usedQuestions.current.add(originalIndex)
    return selectedQuestion
  }, [])

  const handleCellClick = useCallback(
    (col: number, row: number) => {
      if (Date.now() < answerPenaltyUntil) {
        toast({
          title: "",
          description: "",
          duration: 2000,
          className: "p-0 border-0 bg-transparent shadow-none",
          action: <CustomToast type="error" title="Bạn đang bị phạt! Không thể đặt trụ." />,
        })
        return
      }

      if (gameState !== "playing") return
      if (draggingTower) return
      if (col < 2) return

      const existingTower = towers.find((t) => t.col === col && t.row === row)
      if (existingTower) return

      const question = getRandomQuestion()
      setCurrentQuestion(question)
      setPendingTower({ type: "sun", col, row })
      setGameState("quiz")
    },
    [gameState, draggingTower, towers, getRandomQuestion, answerPenaltyUntil, toast],
  )

  const handleAnswerQuestion = useCallback(
    (answerIndex: number) => {
      if (!currentQuestion || !pendingTower) return

      const isCorrect = answerIndex === currentQuestion.correct
      if (isCorrect) {
        toast({
          title: "",
          description: "",
          duration: 2000,
          className: "p-0 border-0 bg-transparent shadow-none",
          action: <CustomToast type="success" title="Chính xác! Trụ đã được đặt." />,
        })

        const towerInfo = TOWER_INFO[pendingTower.type]
        const newTower: Tower = {
          id: nextTowerId.current++,
          type: pendingTower.type,
          col: pendingTower.col,
          row: pendingTower.row,
          x: pendingTower.col * CELL_SIZE + CELL_SIZE / 2,
          y: pendingTower.row * CELL_SIZE + CELL_SIZE / 2,
          damage: towerInfo.damage,
          range: towerInfo.range,
          fireRate: towerInfo.fireRate,
          lastShot: 0,
          angle: 0,
          hp: TOWER_HP,
          maxHp: TOWER_HP,
          upgradeLevel: {
            damage: 0,
            fireRate: 0,
            hp: 0,
          },
        }
        setTowers((prev) => [...prev, newTower])
        setScore((s) => s + 5)
      } else {
        toast({
          title: "",
          description: "",
          duration: 2000,
          className: "p-0 border-0 bg-transparent shadow-none",
          action: <CustomToast type="error" title="Sai rồi! Bị phạt 1.5 giây." />,
        })
        setAnswerPenaltyUntil(Date.now() + 1500)
      }

      setCurrentQuestion(null)
      setPendingTower(null)
      setGameState("playing")
    },
    [currentQuestion, pendingTower, toast],
  )

  const handleHealBase = useCallback(() => {
    if (coins < HEAL_BASE_COST) {
      toast({
        title: "",
        description: "",
        duration: 2000,
        className: "p-0 border-0 bg-transparent shadow-none",
        action: <CustomToast type="error" title="Không đủ xu!" />,
      })
      return
    }

    setHappiness((h) => Math.min(100, h + HEAL_AMOUNT))
    setCoins((c) => c - HEAL_BASE_COST)
    toast({
      title: "",
      description: "",
      duration: 2000,
      className: "p-0 border-0 bg-transparent shadow-none",
      action: <CustomToast type="success" title={`+${HEAL_AMOUNT} HP nhà!`} />,
    })
  }, [coins, toast])

  const handleUpgrade = useCallback(
    (towerType: TowerType, stat: "damage" | "fireRate" | "hp") => {
      if (coins < UPGRADE_COST) return

      setTowers((prev) =>
        prev.map((tower) => {
          if (tower.type !== towerType) return tower

          const upgradeLev = tower.upgradeLevel || { damage: 0, fireRate: 0, hp: 0 }

          let updatedTower = tower
          if (stat === "damage") {
            updatedTower = {
              ...tower,
              damage: tower.damage + 10,
              upgradeLevel: { ...upgradeLev, damage: upgradeLev.damage + 1 },
            }
          } else if (stat === "fireRate") {
            updatedTower = {
              ...tower,
              fireRate: Math.max(300, tower.fireRate * 0.85),
              upgradeLevel: { ...upgradeLev, fireRate: upgradeLev.fireRate + 1 },
            }
          } else {
            updatedTower = {
              ...tower,
              hp: tower.hp + 30,
              maxHp: tower.maxHp + 30,
              upgradeLevel: { ...upgradeLev, hp: upgradeLev.hp + 1 },
            }
          }

          if (selectedTowerForUpgrade && selectedTowerForUpgrade.type === towerType) {
            setSelectedTowerForUpgrade(updatedTower)
          }

          return updatedTower
        }),
      )

      setCoins((c) => c - UPGRADE_COST)
      toast({
        title: "",
        description: "",
        duration: 2000,
        className: "p-0 border-0 bg-transparent shadow-none",
        action: <CustomToast type="success" title="Nâng cấp thành công cho tất cả trụ cùng loại!" />,
      })
    },
    [coins, selectedTowerForUpgrade, toast],
  )

  const handleCanvasMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      if (!canvas) return

      const rect = canvas.getBoundingClientRect()
      const scaleX = CANVAS_WIDTH / rect.width
      const scaleY = CANVAS_HEIGHT / rect.height
      const x = (e.clientX - rect.left) * scaleX
      const y = (e.clientY - rect.top) * scaleY

      // Find tower at this position
      const tower = towers.find((t) => {
        const dx = x - t.x
        const dy = y - t.y
        return Math.sqrt(dx * dx + dy * dy) < CELL_SIZE / 2
      })

      setHoveredTower(tower || null)
    },
    [towers],
  )

  const waveInfo: WaveInfo = {
    currentWave,
    waveTimeRemaining,
    enemiesKilledThisWave,
    bossSpawned,
    bossKilled,
  }

  const isPenalized = Date.now() < answerPenaltyUntil

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 p-4 md:p-8 flex flex-col">
      <div className="max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="text-center space-y-2 mb-6">
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent">
            Family Tower Defense
          </h1>
          <p className="text-gray-600">Bảo vệ gia đình XHCN bằng tri thức và giá trị tiên bộ</p>
        </div>

        {gameState === "playing" && (
          <>
            {/* Stats bar */}
            <div className="mb-4">
              <StatsBar
                happiness={happiness}
                score={score}
                cooldown={cooldown}
                waveInfo={waveInfo}
                coins={coins}
                onHealBase={handleHealBase}
              />
            </div>

            <div className="flex gap-4 items-start">
              {/* Left sidebar - Tower cards */}
              <div className="w-64 shrink-0">
                <TowerSelection
                  cooldown={cooldown}
                  draggingTower={draggingTower}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  isPenalized={isPenalized}
                  towers={towers}
                  onOpenUpgrade={(tower) => {
                    setSelectedTowerForUpgrade(tower)
                    setUpgradeModalOpen(true)
                  }}
                />
              </div>

              {/* Center - Game canvas */}
              <div className="flex-1 relative">
                <canvas
                  ref={canvasRef}
                  width={CANVAS_WIDTH}
                  height={CANVAS_HEIGHT}
                  className="w-full border-4 border-gray-300 rounded-2xl shadow-2xl bg-green-100"
                  onDragOver={handleCanvasDragOver}
                  onDrop={handleCanvasDrop}
                  onMouseMove={handleCanvasMouseMove}
                  onMouseLeave={() => setHoveredTower(null)}
                />

                {hoveredTower && (
                  <div className="absolute top-4 right-4 bg-white/95 backdrop-blur p-4 rounded-xl shadow-xl border-2 border-gray-200 min-w-[200px]">
                    <div className="flex items-center gap-2 mb-2">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-xl shadow-md"
                        style={{
                          background: `linear-gradient(135deg, ${TOWER_INFO[hoveredTower.type].secondaryColor}, ${TOWER_INFO[hoveredTower.type].color})`,
                        }}
                      >
                        {getElementSymbol(TOWER_INFO[hoveredTower.type].element)}
                      </div>
                      <div>
                        <div className="font-bold text-gray-800">{TOWER_INFO[hoveredTower.type].name}</div>
                        <div className="text-xs text-gray-500">Hệ: {TOWER_INFO[hoveredTower.type].element}</div>
                      </div>
                    </div>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Sát thương:</span>
                        <span className="font-bold">{hoveredTower.damage}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Máu:</span>
                        <span className="font-bold">
                          {Math.round(hoveredTower.hp)}/{hoveredTower.maxHp}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Tốc độ:</span>
                        <span className="font-bold">{(1000 / hoveredTower.fireRate).toFixed(1)}/s</span>
                      </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-gray-200">
                      <div className="text-xs text-gray-600 font-semibold mb-1">Khắc hệ:</div>
                      <div className="text-xs text-gray-700">{TOWER_INFO[hoveredTower.type].counters.join(", ")}</div>
                    </div>
                  </div>
                )}

                {gameState === "countdown" && <CountdownOverlay countdown={countdown} />}
              </div>
            </div>
          </>
        )}

        {gameState === "menu" && (
          <MenuOverlay onStart={startGame} onShowInstructions={() => setShowInstructions(true)} />
        )}

        {gameState === "quiz" && currentQuestion && (
          <QuizOverlay question={currentQuestion} onAnswer={handleAnswerQuestion} />
        )}

        {gameState === "gameover" && (
          <GameOverOverlay score={score} wave={currentWave} onRestart={startGame} onBackToMenu={() => setGameState("menu")} />
        )}

        {upgradeModalOpen && selectedTowerForUpgrade && (
          <UpgradeModal
            tower={selectedTowerForUpgrade}
            coins={coins}
            onClose={() => {
              setUpgradeModalOpen(false)
              setSelectedTowerForUpgrade(null)
            }}
            onUpgrade={handleUpgrade}
          />
        )}

        {showInstructions && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <Card className="p-8 max-w-2xl w-full max-h-[85vh] overflow-y-auto space-y-5 bg-white/95 backdrop-blur border-0 shadow-2xl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl">
                    <HelpCircle className="w-6 h-6 text-white" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-800">Hướng dẫn chơi</h2>
                </div>
                <button
                  onClick={() => setShowInstructions(false)}
                  className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"
                >
                  <X className="w-6 h-6 text-gray-500" />
                </button>
              </div>

              <div className="space-y-4 text-gray-700">
                <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
                  <h3 className="font-bold text-emerald-800 mb-2 flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Mục tiêu
                  </h3>
                  <p>
                    Bảo vệ ngôi nhà gia đình XHCN khỏi các thế lực phản động. Đừng để máu nhà (Hạnh phúc) giảm xuống 0%!
                  </p>
                </div>

                <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                  <h3 className="font-bold text-blue-800 mb-2 flex items-center gap-2">
                    <Target className="w-5 h-5" />
                    Cách chơi
                  </h3>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    <li>Kéo thả các trụ phòng thủ vào sân (các ô xanh lá)</li>
                    <li>Trả lời đúng câu hỏi kiến thức để đặt trụ thành công</li>
                    <li>Trụ sẽ tự động bắn kẻ địch trong cùng hàng (cả phía trước và sau)</li>
                    <li>Mỗi kẻ địch chạm nhà sẽ gây 10 damage cho Hạnh phúc gia đình</li>
                    <li>Tiêu diệt kẻ địch để nhận xu và nâng cấp trụ</li>
                  </ul>
                </div>

                <div className="p-4 bg-purple-50 rounded-xl border border-purple-200">
                  <h3 className="font-bold text-purple-800 mb-2 flex items-center gap-2">
                    <Zap className="w-5 h-5" />
                    Hệ thống khắc chế
                  </h3>
                  <p className="text-sm mb-2">Sử dụng trụ phù hợp để khắc chế kẻ địch và gây x2 sát thương!</p>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    <li>
                      <strong>Bình đẳng</strong> khắc Bạo lực & Gia trưởng
                    </li>
                    <li>
                      <strong>Hòa thuận</strong> khắc Gia trưởng & Vô trách nhiệm
                    </li>
                    <li>
                      <strong>Hiếu thảo</strong> khắc Vô trách nhiệm & Thờ ơ
                    </li>
                    <li>
                      <strong>Trách nhiệm</strong> khắc Thờ ơ & Buông thả
                    </li>
                    <li>
                      <strong>Giáo dục</strong> khắc Buông thả & Nghiện ngập
                    </li>
                    <li>
                      <strong>Văn hóa</strong> khắc Nghiện ngập & Bạo lực
                    </li>
                  </ul>
                </div>

                <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
                  <h3 className="font-bold text-amber-800 mb-2 flex items-center gap-2">
                    <Sparkles className="w-5 h-5" />
                    Mẹo chơi
                  </h3>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    <li>Boss xuất hiện cuối mỗi wave - cực kỳ nguy hiểm!</li>
                    <li>Elite enemies (màu đỏ) có thể bắn ngược lại trụ của bạn</li>
                    <li>Trả lời sai câu hỏi sẽ bị phạt không đặt trụ trong 5 giây</li>
                    <li>Nâng cấp trụ bằng xu để tăng sát thương, tốc độ và máu</li>
                    <li>Rê chuột vào trụ để xem thông tin chi tiết</li>
                  </ul>
                </div>
              </div>

              <Button
                onClick={() => setShowInstructions(false)}
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600"
              >
                Đã hiểu
              </Button>
            </Card>
          </div>
        )}
      </div>
      {centerCountdownVisible &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center pointer-events-none">
            <div className="pointer-events-auto animate-in zoom-in-95 duration-300">
              <div className="rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-500 p-8 md:p-12 shadow-2xl backdrop-blur-lg min-w-[320px] md:min-w-[720px] min-h-[320px] md:min-h-[420px] flex flex-col items-center justify-center">
                <div className="text-[5.5rem] md:text-[10rem] font-extrabold text-white leading-none drop-shadow-[0_18px_40px_rgba(0,0,0,0.45)] animate-pulse">
                  {centerCountdownValue}
                </div>
                <div className="text-white/95 text-lg md:text-2xl font-semibold tracking-wide mt-4">Chuẩn bị...</div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
