import { useEffect, useRef, useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import {
  Loader2,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import 'react-pdf/dist/Page/TextLayer.css'
import 'react-pdf/dist/Page/AnnotationLayer.css'

// Worker de pdf.js resuelto por Vite (queda servido desde el mismo dominio).
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

/**
 * Visor de PDF dentro de la app (pdf.js). Funciona igual en móvil, desktop y en
 * la PWA instalada — no abre el navegador externo. Se puede expandir a pantalla
 * completa y volver a contraer.
 */
export default function PdfViewer({
  url,
  title,
  fill = false,
}: {
  url: string
  title?: string
  /** true → ocupa todo el alto del contenedor padre (en vez de 70vh). */
  fill?: boolean
}) {
  const [numPages, setNumPages] = useState(0)
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [expanded, setExpanded] = useState(false)
  const [width, setWidth] = useState(0)
  const boxRef = useRef<HTMLDivElement>(null)

  // Ancho disponible para escalar la página (se recalcula al rotar/redimensionar).
  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? 0
      if (w > 0) setWidth(w)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [expanded])

  // Al expandir, bloquea el scroll del fondo; Escape contrae.
  useEffect(() => {
    if (!expanded) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [expanded])

  const pageWidth = Math.max(240, Math.floor((width || 320) * zoom) - 8)

  const controls = (
    <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-gray-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur">
      <div className="flex items-center gap-1">
        <button
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page <= 1}
          aria-label="Página anterior"
          className="w-8 h-8 flex items-center justify-center rounded-full text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 disabled:opacity-40"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>
        <span className="text-xs font-semibold text-gray-600 dark:text-slate-300 tabular-nums min-w-[4.5rem] text-center">
          {numPages ? `${page} / ${numPages}` : '…'}
        </span>
        <button
          onClick={() => setPage((p) => Math.min(numPages || 1, p + 1))}
          disabled={!numPages || page >= numPages}
          aria-label="Página siguiente"
          className="w-8 h-8 flex items-center justify-center rounded-full text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 disabled:opacity-40"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(2)))}
          disabled={zoom <= 0.6}
          aria-label="Alejar"
          className="w-8 h-8 flex items-center justify-center rounded-full text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 disabled:opacity-40"
        >
          <ZoomOut className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          onClick={() => setZoom((z) => Math.min(3, +(z + 0.2).toFixed(2)))}
          disabled={zoom >= 3}
          aria-label="Acercar"
          className="w-8 h-8 flex items-center justify-center rounded-full text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 disabled:opacity-40"
        >
          <ZoomIn className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          onClick={() => {
            setExpanded((e) => !e)
            setZoom(1)
          }}
          aria-label={expanded ? 'Contraer' : 'Pantalla completa'}
          title={expanded ? 'Contraer' : 'Pantalla completa'}
          className="w-8 h-8 flex items-center justify-center rounded-full text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800"
        >
          {expanded ? (
            <Minimize2 className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Maximize2 className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  )

  const doc = (
    <div ref={boxRef} className="flex-1 overflow-auto bg-gray-100 dark:bg-slate-950 p-2">
      <Document
        file={url}
        onLoadSuccess={({ numPages: n }) => setNumPages(n)}
        loading={
          <div className="flex items-center justify-center gap-2 py-16 text-gray-500 dark:text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            Cargando PDF…
          </div>
        }
        error={
          <p className="py-16 text-center text-sm text-red-500">
            No se pudo mostrar el PDF. Usa el botón Descargar.
          </p>
        }
        className="flex justify-center"
      >
        <Page
          pageNumber={page}
          width={pageWidth}
          renderAnnotationLayer={false}
          className="shadow-lg mx-auto"
        />
      </Document>
    </div>
  )

  if (expanded) {
    return (
      <div
        className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-slate-900"
        role="dialog"
        aria-modal="true"
        aria-label={title ? `PDF: ${title}` : 'PDF'}
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {controls}
        {doc}
      </div>
    )
  }

  return (
    <div
      className={`flex flex-col rounded-2xl overflow-hidden border border-gray-200 dark:border-slate-800 ${
        fill ? 'h-full' : 'h-[70vh]'
      }`}
    >
      {controls}
      {doc}
    </div>
  )
}
