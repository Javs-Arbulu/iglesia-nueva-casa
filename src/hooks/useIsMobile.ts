import { useEffect, useState } from 'react'

/**
 * ¿Pantalla pequeña? Se usa para decidir el modo de los PDF: los navegadores
 * móviles (iOS Safari, Chrome Android) NO renderizan PDFs dentro de un <iframe>,
 * así que en móvil se abren con el visor nativo.
 */
export function useIsMobile(breakpoint = 768): boolean {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < breakpoint
  )

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`)
    const onChange = () => setIsMobile(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [breakpoint])

  return isMobile
}
