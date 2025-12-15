"use client"

import { CheckCircle2, XCircle, Skull } from "lucide-react"

interface CustomToastProps {
  type: "success" | "error" | "boss"
  title: string
}

export function CustomToast({ type, title }: CustomToastProps) {
  const configs = {
    success: {
      icon: CheckCircle2,
      bg: "bg-amber-50",
      textColor: "text-amber-900",
      iconColor: "text-green-600",
      borderColor: "border-amber-200",
    },
    error: {
      icon: XCircle,
      bg: "bg-red-50",
      textColor: "text-red-900",
      iconColor: "text-red-600",
      borderColor: "border-red-200",
    },
    boss: {
      icon: Skull,
      bg: "bg-pink-50",
      textColor: "text-pink-900",
      iconColor: "text-pink-600",
      borderColor: "border-pink-200",
    },
  }

  const config = configs[type]
  const Icon = config.icon

  return (
    <div
      className={`flex items-center gap-3 px-6 py-3.5 rounded-xl ${config.bg} border ${config.borderColor} shadow-lg min-w-[320px] animate-in slide-in-from-bottom-5 duration-300`}
    >
      <Icon className={`w-5 h-5 ${config.iconColor} flex-shrink-0`} />
      <div className="flex-1">
        <p className={`font-semibold text-base ${config.textColor}`}>{title}</p>
      </div>
    </div>
  )
}

interface CountdownToastProps {
  value: number | string
  subtitle?: string
}

export function CountdownToast({ value, subtitle = 'Chuẩn bị' }: CountdownToastProps) {
  return (
    <div className="flex flex-col items-center gap-1 px-6 py-4 rounded-xl bg-white/95 border border-gray-200 shadow-lg min-w-[160px] animate-in zoom-in-95 duration-300">
      <div className="text-sm text-gray-500">{subtitle}</div>
      <div className="text-4xl font-extrabold text-gray-900 -mt-1 animate-pulse">{value}</div>
    </div>
  )
}
