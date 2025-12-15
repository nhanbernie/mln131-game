"use client"

import React from 'react'

export default function F12Guard() {
  const [show, setShow] = React.useState(false)
  const timeoutRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'F12' || (e as any).keyCode === 123) {
        e.preventDefault()
        e.stopPropagation()
        setShow(true)
        if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
        timeoutRef.current = window.setTimeout(() => setShow(false), 2000)
      }
    }

    function onContextMenu(e: MouseEvent) {
      e.preventDefault()
      e.stopPropagation()
      setShow(true)
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
      timeoutRef.current = window.setTimeout(() => setShow(false), 2000)
    }

    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('contextmenu', onContextMenu, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('contextmenu', onContextMenu, true)
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
    }
  }, [])

  if (!show) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-[99999] flex items-start justify-center pt-12">
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto w-[95%] sm:w-3/4 md:w-1/2 lg:w-1/3 mx-4 px-8 py-6 rounded-3xl bg-gradient-to-r from-red-500 via-red-600 to-red-700 text-white shadow-2xl transform transition-all animate-in zoom-in-95 duration-300 flex items-center gap-6"
      >
        <div className="text-3xl sm:text-4xl">🚫</div>
        <div className="flex-1 text-center">
          <div className="text-2xl sm:text-4xl font-extrabold leading-tight">
            Ê kìa ai cho dùng f12
          </div>
        </div>
      </div>
    </div>
  )
}
