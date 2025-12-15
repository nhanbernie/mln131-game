"use client"

import type React from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import {
  Shield,
  Play,
  HelpCircle,
  Book,
  RotateCcw,
  Heart,
  ArrowUp,
  X,
  Zap,
  Activity,
  Target,
  Clock,
  Sparkles,
  Skull,
  Coins,
} from "lucide-react"
import type { TowerType, Question, Tower, WaveInfo } from "@/lib/types"
import { TOWER_INFO, UPGRADE_COST, HEAL_BASE_COST } from "@/lib/constants"
import { getElementSymbol } from "@/lib/game-utils"
import { useState, useEffect, useRef } from "react"
import { createPortal } from "react-dom"

interface StatsBarProps {
  happiness: number
  score: number
  cooldown: number
  waveInfo: WaveInfo
  coins: number
  onHealBase: () => void
}

export function StatsBar({ happiness, score, cooldown, waveInfo, coins, onHealBase }: StatsBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-4 bg-white/95 backdrop-blur rounded-2xl p-4 shadow-xl border border-white/20">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-red-100 rounded-full">
          <Heart className="w-5 h-5 text-red-500" />
        </div>
        <div className="flex flex-col">
          <span className="text-xs text-gray-500 font-medium">Hạnh phúc</span>
          <div className="flex items-center gap-2">
            <Progress value={happiness} className="w-28 h-2" />
            <span className="text-sm font-bold text-gray-700">{happiness}%</span>
          </div>
        </div>
      </div>
      <div className="h-8 w-px bg-gray-200" />
      <Badge className="text-base px-4 py-1.5 bg-purple-500 hover:bg-purple-500">
        <Zap className="w-4 h-4 mr-1" />
        Wave {waveInfo.currentWave}
      </Badge>
      <Badge variant="outline" className="text-base px-4 py-1.5 border-blue-400 text-blue-600">
        <Clock className="w-4 h-4 mr-1" />
        {waveInfo.waveTimeRemaining}s
      </Badge>
      <Badge variant="outline" className="text-base px-4 py-1.5 border-amber-400 text-amber-600">
        <Sparkles className="w-4 h-4 mr-1" />
        {score} điểm
      </Badge>
      <Badge variant="outline" className="text-base px-4 py-1.5 border-orange-400 text-orange-600">
        <Coins className="w-4 h-4 mr-1" />
        {coins} xu
      </Badge>
      <Button
        onClick={onHealBase}
        size="sm"
        variant="outline"
        className="gap-1.5 border-green-400 text-green-600 hover:bg-green-50 bg-transparent"
      >
        <Heart className="w-4 h-4" />
        Hồi máu ({HEAL_BASE_COST} xu)
      </Button>
      {waveInfo.bossSpawned && !waveInfo.bossKilled && (
        <Badge variant="destructive" className="animate-pulse text-base px-4 py-1.5">
          <Skull className="w-4 h-4 mr-1" />
          BOSS!
        </Badge>
      )}
      {cooldown > 0 && (
        <Badge variant="destructive" className="animate-pulse text-base px-4 py-1.5">
          Chờ {cooldown}s
        </Badge>
      )}
    </div>
  )
}

interface CountdownOverlayProps {
  countdown: number
}

export function CountdownOverlay({ countdown }: CountdownOverlayProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-2xl">
      <div className="text-center">
        <div className="text-9xl font-bold text-white animate-ping">{countdown}</div>
        <p className="text-2xl text-white/80 mt-4">Chuẩn bị...</p>
      </div>
    </div>
  )
}

interface TowerSelectionProps {
  cooldown: number
  draggingTower: TowerType | null
  onDragStart: (e: React.DragEvent<HTMLDivElement>, type: TowerType) => void
  onDragEnd: () => void
  isPenalized: boolean
  towers: Tower[]
  onOpenUpgrade: (tower: Tower) => void
}

export function TowerSelection({
  cooldown,
  draggingTower,
  onDragStart,
  onDragEnd,
  isPenalized,
  towers,
  onOpenUpgrade,
}: TowerSelectionProps) {
  const [hoveredCard, setHoveredCard] = useState<TowerType | null>(null)

  const createDragImage = (type: TowerType) => {
    const info = TOWER_INFO[type]
    const dragImg = document.createElement("div")
    dragImg.style.position = "absolute"
    dragImg.style.top = "-1000px"
    dragImg.style.width = "60px"
    dragImg.style.height = "60px"
    dragImg.style.borderRadius = "12px"
    dragImg.style.background = `linear-gradient(135deg, ${info.secondaryColor}, ${info.color})`
    dragImg.style.display = "flex"
    dragImg.style.alignItems = "center"
    dragImg.style.justifyContent = "center"
    dragImg.style.fontSize = "30px"
    dragImg.style.boxShadow = "0 10px 30px rgba(0,0,0,0.3)"
    dragImg.textContent = getElementSymbol(info.element)
    document.body.appendChild(dragImg)
    return dragImg
  }

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, type: TowerType) => {
    const dragImg = createDragImage(type)
    e.dataTransfer.setDragImage(dragImg, 30, 30)
    setTimeout(() => document.body.removeChild(dragImg), 0)
    onDragStart(e, type)
  }

  return (
    <Card className="p-4 w-full bg-white/95 backdrop-blur border-0 shadow-xl sticky top-4">
      <h3 className="text-base font-bold mb-3 flex items-center gap-2 text-gray-800">
        <Shield className="w-4 h-4 text-amber-500" />
        Trụ phòng thủ
      </h3>
      <p className="text-xs text-gray-500 mb-4">Kéo thả vào sân để đặt</p>

      <div className="grid grid-cols-1 gap-3 relative">
        {(Object.keys(TOWER_INFO) as TowerType[]).map((type) => {
          const info = TOWER_INFO[type]
          const isDragging = draggingTower === type
          const isDisabled = cooldown > 0 || isPenalized

          const placedTowers = towers.filter((t) => t.type === type)
          const firstTower = placedTowers[0]

          return (
            <div
              key={type}
              draggable={!isDisabled}
              onDragStart={(e) => handleDragStart(e, type)}
              onDragEnd={onDragEnd}
              onMouseEnter={() => setHoveredCard(type)}
              onMouseLeave={() => setHoveredCard(null)}
              className={`relative p-3 rounded-xl border-2 transition-all select-none ${isDragging
                ? "border-amber-500 bg-amber-50 scale-105 shadow-lg opacity-60"
                : "border-gray-200 hover:border-amber-300 hover:bg-amber-50/50 hover:shadow-md"
                } ${isDisabled ? "opacity-50 cursor-not-allowed" : "cursor-grab active:cursor-grabbing"}`}
              style={{
                background: isDragging ? `linear-gradient(135deg, ${info.color}20, white)` : undefined,
              }}
            >
              {placedTowers.length > 0 && (
                <button
                  onClick={() => onOpenUpgrade(firstTower)}
                  className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-110 z-10"
                  title="Nâng cấp trụ"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
              )}

              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 shrink-0 rounded-lg flex items-center justify-center text-white text-xl shadow-md"
                  style={{ background: `linear-gradient(135deg, ${info.secondaryColor}, ${info.color})` }}
                >
                  {getElementSymbol(info.element)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold truncate" style={{ color: info.color }}>
                    {info.name}
                  </div>
                  <div className="text-xs text-gray-600 flex items-center gap-2">
                    <span>DMG: {firstTower ? firstTower.damage : info.damage}</span>
                    <span>HP: {firstTower ? Math.round(firstTower.hp) : info.hp}</span>
                  </div>
                </div>
              </div>

              {hoveredCard === type && (
                <div className="absolute left-1/2 -translate-x-1/2 bottom-full translate-y-1 bg-white/95 backdrop-blur p-4 rounded-xl shadow-xl border-2 border-gray-200 min-w-[220px] z-50 animate-in fade-in duration-200">
                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-xl shadow-md"
                      style={{ background: `linear-gradient(135deg, ${info.secondaryColor}, ${info.color})` }}
                    >
                      {getElementSymbol(info.element)}
                    </div>
                    <div>
                      <div className="font-bold text-gray-800 text-sm">{info.name}</div>
                      <div className="text-xs text-gray-500">Hệ: {info.element}</div>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Sát thương:</span>
                      <span className="font-bold">{firstTower ? firstTower.damage : info.damage}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Máu:</span>
                      <span className="font-bold">{firstTower ? Math.round(firstTower.hp) : info.hp}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tốc độ:</span>
                      <span className="font-bold">
                        {firstTower ? (1000 / firstTower.fireRate).toFixed(1) : (1000 / info.fireRate).toFixed(1)}/s
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="text-xs text-gray-600 font-semibold mb-1">Khắc hệ:</div>
                    <div className="text-xs text-gray-700 font-medium">{info.counters.join(", ")}</div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Card>
  )
}

interface MenuOverlayProps {
  onStart: () => void
  onShowInstructions: () => void
}

export function MenuOverlay({ onStart, onShowInstructions }: MenuOverlayProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-2xl p-6">
      <Card className="p-10 text-center space-y-6 w-full max-w-3xl bg-white/95 backdrop-blur border-0 shadow-2xl rounded-3xl">
        <div className="flex justify-center">
          <div className="p-6 bg-gradient-to-br from-amber-400 to-orange-500 rounded-3xl shadow-xl">
            <Shield className="w-16 h-16 text-white" />
          </div>
        </div>
        <h2 className="text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
          Family Tower Defense
        </h2>
        <p className="text-gray-600 text-lg max-w-2xl mx-auto">
          Bảo vệ ngôi nhà XHCN bằng các giá trị gia đình tiên bộ! Kéo thả trụ vào sân và trả lời đúng câu hỏi để đặt.
        </p>
        <div className="flex flex-col gap-3 pt-2 max-w-xl mx-auto w-full">
          <Button
            onClick={onStart}
            size="lg"
            className="w-full gap-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-xl h-14 shadow-lg cursor-pointer hover:scale-[1.02] transition-transform"
          >
            <Play className="w-6 h-6" /> Bắt đầu chơi
          </Button>
          <div>
            <Button
              onClick={onShowInstructions}
              variant="outline"
              size="lg"
              className="w-full gap-2 h-12 bg-transparent cursor-pointer hover:scale-[1.02] transition-transform"
            >
              <HelpCircle className="w-5 h-5" /> Hướng dẫn chơi
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}

interface QuizOverlayProps {
  question: Question
  onAnswer: (index: number) => void
}

export function QuizOverlay({ question, onAnswer }: QuizOverlayProps) {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/80 backdrop-blur-md z-50 p-4">
      <Card className="p-8 max-w-3xl w-full max-h-[85vh] overflow-y-auto space-y-6 bg-gradient-to-br from-white via-emerald-50 to-teal-50 backdrop-blur border-2 border-emerald-400/50 shadow-2xl animate-in zoom-in-95 duration-300">
        {/* Header */}
        <div className="flex items-start gap-4">
          <div className="p-4 bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 rounded-2xl shadow-xl shrink-0">
            <Book className="w-8 h-8 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent mb-1">
              Câu hỏi kiến thức
            </h3>
            <p className="text-sm text-gray-600">Trả lời đúng để đặt trụ phòng thủ</p>
          </div>
        </div>

        {/* Question Box */}
        <div className="p-6 bg-white/90 rounded-2xl border-2 border-emerald-400/60 shadow-lg relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/50 to-teal-50/50 pointer-events-none" />
          <p className="text-lg md:text-xl font-semibold text-gray-800 leading-relaxed text-pretty relative z-10">
            {question.question}
          </p>
        </div>

        {/* Options */}
        <div className="grid gap-4">
          {question.options.map((option, idx) => (
            <Button
              key={idx}
              variant="outline"
              className="justify-start text-left h-auto min-h-[4rem] py-5 px-6 hover:bg-gradient-to-r hover:from-emerald-50 hover:to-teal-50 hover:border-emerald-500 hover:shadow-xl hover:scale-[1.02] transition-all duration-200 bg-white/95 backdrop-blur border-2 border-gray-300 group relative overflow-hidden"
              onClick={() => onAnswer(idx)}
            >
              {/* Hover gradient effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/0 via-teal-500/0 to-cyan-500/0 group-hover:from-emerald-500/10 group-hover:via-teal-500/10 group-hover:to-cyan-500/10 transition-all duration-300" />

              {/* Option text - no letter badge since JSON already has them */}
              <span className="text-gray-700 group-hover:text-gray-900 flex-1 break-words text-base md:text-lg leading-relaxed font-medium relative z-10">
                {option}
              </span>
            </Button>
          ))}
        </div>

        {/* Footer hint */}
        <div className="flex items-center justify-center gap-2 pt-2">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-emerald-300 to-transparent" />
          <p className="text-sm text-gray-500 font-medium px-3">Chọn câu trả lời của bạn</p>
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-emerald-300 to-transparent" />
        </div>
      </Card>
    </div>
  )
}

interface GameOverOverlayProps {
  score: number
  wave: number
  onRestart: () => void
  onBackToMenu?: () => void
}

export function GameOverOverlay({ score, wave, onRestart, onBackToMenu }: GameOverOverlayProps) {
  return (
    <div className="fixed inset-0 flex items-start justify-center bg-black/70 backdrop-blur-sm p-6 z-50">
      <Card className="mt-12 p-8 text-center space-y-6 w-full max-w-2xl bg-white/95 backdrop-blur border-0 shadow-2xl rounded-3xl">
        <div className="flex justify-center">
          <div className="p-6 bg-red-50 rounded-full shadow-inner">
            <Heart className="w-16 h-16 text-red-500" />
          </div>
        </div>
        <h2 className="text-4xl font-extrabold text-red-600">Game Over!</h2>
        <p className="text-lg text-gray-600">Gia đình đã tan vỡ... nhưng bạn vẫn có thể thử lại!</p>

        <div className="flex flex-col md:flex-row items-center md:items-stretch gap-6 md:gap-10 justify-center">
          <div className="flex-1 text-center">
            <p className="text-sm text-gray-500">Điểm số của bạn</p>
            <div className="mt-2 inline-flex items-center justify-center w-36 h-36 rounded-full bg-white shadow-md">
              <span className="text-5xl font-extrabold text-amber-500">{score}</span>
            </div>
            <p className="mt-3 text-gray-500">Đã vượt qua <span className="font-bold text-purple-600">{wave - 1}</span> wave</p>
          </div>

          <div className="flex-1 text-left space-y-3 max-w-sm">
            <div className="p-4 bg-red-50 rounded-xl border border-red-100">
              <p className="font-semibold text-gray-800">Gợi ý nâng cao</p>
              <p className="text-sm text-gray-600 mt-1">Thử đặt trụ hỗ trợ gần cổng để giảm sát thương vào cơ sở.</p>
            </div>
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-100">
              <p className="font-semibold text-gray-800">Mẹo</p>
              <p className="text-sm text-gray-600 mt-1">Sử dụng tiền nâng cấp trụ quan trọng hơn mua trụ mới ở giữa trận.</p>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={onRestart}
                size="lg"
                className="flex-1 gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:scale-[1.02] transition-transform cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" /> Chơi lại
              </Button>
              <Button
                onClick={() => onBackToMenu && onBackToMenu()}
                size="lg"
                variant="outline"
                className="flex-1 hover:scale-[1.02] transition-transform cursor-pointer"
              >
                <X className="w-5 h-5" /> Về menu
              </Button>
            </div>
            <div className="text-sm text-gray-500 text-center">Chia sẻ điểm số của bạn để thử thách bạn bè!</div>
          </div>
        </div>
      </Card>
    </div>
  )
}

interface UpgradeModalProps {
  tower: Tower
  coins: number
  onClose: () => void
  onUpgrade: (towerType: TowerType, stat: "damage" | "fireRate" | "hp") => void
}

export function UpgradeModal({ tower, coins, onClose, onUpgrade }: UpgradeModalProps) {
  const info = TOWER_INFO[tower.type]
  const upgradeLevel = tower.upgradeLevel || { damage: 0, fireRate: 0, hp: 0 }

  const upgrades = [
    {
      stat: "damage" as const,
      icon: Target,
      label: "Sát thương",
      current: tower.damage,
      bonus: "+10 DMG",
      level: upgradeLevel.damage,
    },
    {
      stat: "fireRate" as const,
      icon: Zap,
      label: "Tốc độ bắn",
      current: `${(1000 / tower.fireRate).toFixed(1)}/s`,
      bonus: "+15% tốc độ",
      level: upgradeLevel.fireRate,
    },
    {
      stat: "hp" as const,
      icon: Activity,
      label: "Máu",
      current: Math.round(tower.hp),
      bonus: "+30 HP",
      level: upgradeLevel.hp,
    },
  ]

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <Card className="p-6 max-w-md w-full space-y-5 bg-white/95 backdrop-blur border-0 shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-2xl shadow-md shrink-0"
              style={{ background: `linear-gradient(135deg, ${info.secondaryColor}, ${info.color})` }}
            >
              {getElementSymbol(info.element)}
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-800">{info.name}</h3>
              <p className="text-sm text-gray-500">Nâng cấp tất cả trụ cùng loại</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="space-y-3">
          {upgrades.map((upgrade) => {
            const canAfford = coins >= UPGRADE_COST
            const Icon = upgrade.icon

            return (
              <div
                key={upgrade.stat}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200"
              >
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-sm">
                    <Icon className="w-5 h-5" style={{ color: info.color }} />
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-800">{upgrade.label}</div>
                    <div className="text-sm text-gray-500">
                      Hiện tại: {upgrade.current} • Cấp {upgrade.level}
                    </div>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => onUpgrade(tower.type, upgrade.stat)}
                  disabled={!canAfford}
                  className="gap-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 disabled:opacity-50"
                >
                  <span className="font-bold">{UPGRADE_COST} xu</span>
                </Button>
              </div>
            )
          })}
        </div>

        <div className="pt-2 text-center text-sm text-gray-500">
          Bạn có <span className="font-bold text-amber-600">{coins} xu</span>
        </div>
      </Card>
    </div>
  )
}

interface TowerCardProps {
  type: TowerType
  onDragStart: (e: React.DragEvent<HTMLDivElement>, type: TowerType) => void
  gold: number
  upgrades: { damage: number; fireRate: number; hp: number }
}

export function TowerCard({ type, onDragStart, gold, upgrades }: TowerCardProps) {
  const info = TOWER_INFO[type]
  const [showTooltip, setShowTooltip] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 })

  useEffect(() => {
    if (showTooltip && cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect()
      const tooltipHeight = 220 // estimated tooltip height
      const tooltipWidth = 280

      // Center horizontally relative to card
      let xPosition = rect.left + rect.width / 2

      // Position above the card with gap
      let yPosition = rect.top - tooltipHeight - 10

      // If tooltip would go off top of screen, position it below
      if (yPosition < 10) {
        yPosition = rect.bottom + 10
      }

      // Ensure tooltip doesn't go off screen horizontally
      if (xPosition - tooltipWidth / 2 < 10) {
        xPosition = tooltipWidth / 2 + 10
      } else if (xPosition + tooltipWidth / 2 > window.innerWidth - 10) {
        xPosition = window.innerWidth - tooltipWidth / 2 - 10
      }

      setTooltipPosition({
        x: xPosition,
        y: yPosition,
      })
    }
  }, [showTooltip])

  const createDragImage = (type: TowerType) => {
    const info = TOWER_INFO[type]
    const dragImg = document.createElement("div")
    dragImg.style.position = "absolute"
    dragImg.style.top = "-1000px"
    dragImg.style.width = "60px"
    dragImg.style.height = "60px"
    dragImg.style.borderRadius = "50%"
    dragImg.style.background = `linear-gradient(135deg, ${info.secondaryColor}, ${info.color})`
    dragImg.style.display = "flex"
    dragImg.style.alignItems = "center"
    dragImg.style.justifyContent = "center"
    dragImg.style.fontSize = "30px"
    dragImg.style.boxShadow = "0 10px 30px rgba(0,0,0,0.3)"
    dragImg.textContent = getElementSymbol(info.element)
    document.body.appendChild(dragImg)
    return dragImg
  }

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, type: TowerType) => {
    const dragImg = createDragImage(type)
    e.dataTransfer.setDragImage(dragImg, 30, 30)
    e.dataTransfer.effectAllowed = "copy"
    setTimeout(() => document.body.removeChild(dragImg), 0)
    onDragStart(e, type)
  }

  const currentDamage = info.damage + (upgrades.damage || 0) * 10
  const currentHp = info.hp + (upgrades.hp || 0) * 50
  const currentFireRate = info.fireRate - (upgrades.fireRate || 0) * 50

  const tooltipElement = showTooltip
    ? createPortal(
      <div
        className="fixed bg-gray-900 text-white text-xs rounded-lg p-3 shadow-2xl pointer-events-none"
        style={{
          zIndex: 2147483647,
          left: `${tooltipPosition.x}px`,
          top: `${tooltipPosition.y}px`,
          transform: "translateX(-50%)",
          width: "280px",
          maxWidth: "90vw",
        }}
      >
        <div className="font-bold text-sm mb-2 text-center" style={{ color: info.color }}>
          {info.name}
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <span className="text-gray-400">Sát thương:</span>
            <span className="font-semibold text-red-400">{currentDamage}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Máu:</span>
            <span className="font-semibold text-green-400">{currentHp}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Tốc độ:</span>
            <span className="font-semibold text-blue-400">{(currentFireRate / 1000).toFixed(1)}/s</span>
          </div>
          <div className="border-t border-gray-700 my-2 pt-2">
            <div className="text-gray-400 mb-1">Khác hệ:</div>
            <div className="text-sm font-medium" style={{ color: info.color }}>
              {info.element}
            </div>
          </div>
          {info.counters && info.counters.length > 0 && (
            <div className="border-t border-gray-700 pt-2">
              <div className="flex items-start gap-1.5 mb-1">
                <span className="text-green-400 font-bold">✓</span>
                <div className="flex-1">
                  <span className="text-gray-400">Mạnh với:</span>
                  <div className="text-green-300 text-sm font-medium">{info.counters.join(", ")}</div>
                </div>
              </div>
            </div>
          )}
          {info.weakTo && info.weakTo.length > 0 && (
            <div className="flex items-start gap-1.5">
              <span className="text-red-400 font-bold">✗</span>
              <div className="flex-1">
                <span className="text-gray-400">Yếu với:</span>
                <div className="text-red-300 text-sm font-medium">{info.weakTo.join(", ")}</div>
              </div>
            </div>
          )}
        </div>
      </div>,
      document.body,
    )
    : null

  return (
    <>
      <div
        ref={cardRef}
        draggable
        onDragStart={(e) => handleDragStart(e, type)}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className={cn(
          "flex items-center gap-3 p-3 rounded-xl border-2 transition-all duration-200 cursor-grab active:cursor-grabbing select-none",
          gold >= info.cost
            ? "bg-white border-gray-300 hover:border-yellow-400 hover:shadow-lg hover:scale-[1.02]"
            : "bg-gray-100 border-gray-200 opacity-50 cursor-not-allowed",
        )}
      >
        {/* Tower Icon */}
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-md shrink-0"
          style={{
            background: `linear-gradient(135deg, ${info.secondaryColor}, ${info.color})`,
          }}
        >
          {getElementSymbol(info.element)}
        </div>

        {/* Tower Info */}
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-sm truncate" style={{ color: info.color }}>
            {info.name}
          </h4>
          <p className="text-xs text-gray-600">
            DMG: {currentDamage} HP: {currentHp}
          </p>
        </div>
      </div>
      {tooltipElement}
    </>
  )
}
