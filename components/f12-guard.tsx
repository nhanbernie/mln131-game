"use client"

import React from 'react'

export default function F12Guard() {
  const [show, setShow] = React.useState(false)
  const [devToolsOpen, setDevToolsOpen] = React.useState(false)
  const timeoutRef = React.useRef<number | null>(null)
  const checkIntervalRef = React.useRef<number | null>(null)
  const debuggerIntervalRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    // Detect if DevTools is already open or opened later
    function detectDevTools() {
      const threshold = 160
      const widthThreshold = window.outerWidth - window.innerWidth > threshold
      const heightThreshold = window.outerHeight - window.innerHeight > threshold
      
      // Check if devtools is open
      if (widthThreshold || heightThreshold) {
        setShow(true)
        setDevToolsOpen(true)
        if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
      } else {
        setDevToolsOpen(false)
        setShow(false)
      }
    }

    // Anti-debugger trap - makes DevTools unusable
    function antiDebugger() {
      setInterval(() => {
        debugger
      }, 100)
    }

    // Check on mount (for already opened devtools)
    detectDevTools()

    // Check periodically
    checkIntervalRef.current = window.setInterval(detectDevTools, 500)
    
    // Start debugger trap
    antiDebugger()

    function onKeyDown(e: KeyboardEvent) {
      // F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C, Ctrl+U
      if (
        e.key === 'F12' || 
        (e as any).keyCode === 123 ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
        (e.ctrlKey && e.key === 'u')
      ) {
        e.preventDefault()
        e.stopPropagation()
        setShow(true)
        setDevToolsOpen(true)
        if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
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
      if (debuggerIntervalRef.current) window.clearInterval(debuggerIntervalRef.current)
    }
  }, [])

  return (
    <>
      {/* Blocking overlay when DevTools is open */}
      {devToolsOpen && (
        <div className="fixed inset-0 z-[99998] bg-black/95 backdrop-blur-xl flex items-center justify-center">
          <div className="text-center space-y-6 p-8">
            <div className="text-9xl animate-bounce">🚫</div>
            <div className="text-white">
              <h1 className="text-5xl font-extrabold mb-4 text-red-500">
                Ê kìa ai cho dùng f12
              </h1>
              <p className="text-2xl text-gray-300 mb-6">
                Đóng DevTools để tiếp tục sử dụng
              </p>
              <div className="text-sm text-gray-400">
                Trang web này không cho phép mở công cụ phát triển
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Warning toast */}
      {show && (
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
      )}
    </>
  )
}
