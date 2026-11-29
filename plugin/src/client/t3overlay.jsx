import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import T3Shell from './t3shell.jsx'

/**
 * Hosts the T3 surface above the untouched native sidebar. Keeping the native
 * sidebar mounted is what lets its settings/account panel open above T3 without
 * tearing T3 down. The overlay measures the sidebar's real column so resize,
 * drawer, and rail layouts stay aligned.
 */
export default function T3OverlayHost({ mode, actions, t, ...rest }) {
  const [current, setCurrent] = useState(() => mode.get())
  const [frame, setFrame] = useState(null)

  useEffect(() => mode.subscribe(setCurrent), [mode])


  useEffect(() => {
    if (current !== 't3') return undefined
    let root = null
    let frameId = 0
    let observer = null

    const measure = () => {
      if (root === null) {
        const scrollport = document.querySelector('[data-sidebar-scrollport]')
        root = scrollport?.parentElement?.parentElement ?? null
      }
      const rect = root?.getBoundingClientRect()
      setFrame({
        left: rect?.left ?? 0,
        width: rect?.width ?? 280,
        height: window.innerHeight,
      })
    }

    measure()
    if (root === null) {
      const retry = () => {
        measure()
        if (root === null) frameId = window.requestAnimationFrame(retry)
      }
      frameId = window.requestAnimationFrame(retry)
    }
    if (root !== null) {
      observer = new ResizeObserver(measure)
      observer.observe(root)
    }
    window.addEventListener('resize', measure)
    return () => {
      window.cancelAnimationFrame(frameId)
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [current])

  if (current !== 't3' || frame === null) return null
  return createPortal(
    <div
      className="t3s-overlay"
      style={{
        position: 'fixed',
        left: frame.left,
        top: 0,
        width: frame.width,
        height: frame.height,
        overflow: 'hidden',
        pointerEvents: 'auto',
        zIndex: 60,
      }}
    >
      <T3Shell
        {...rest}
        actions={actions}
        t={t}
        wide={frame.width > 76}
        collapsed={frame.width <= 76}
      />
    </div>,
    document.body,
  )
}
