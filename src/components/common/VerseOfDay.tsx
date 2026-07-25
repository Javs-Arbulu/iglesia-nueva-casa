import { useEffect, useState } from 'react'
import { BookOpen, ChevronDown } from 'lucide-react'
import { loadContent, pickVerseOfDay, type SiteVerse } from '@/services/content'
import { FALLBACK_VERSE } from '@/lib/versiculos'

/**
 * Tarjeta "Versículo del día". El texto lo genera el cron (api.bible) y se
 * guarda en content_blocks; aquí solo se lee (con fallback). En el portal se usa
 * colapsable; en el dashboard, fija.
 */
export default function VerseOfDay({ collapsible = false }: { collapsible?: boolean }) {
  const [verse, setVerse] = useState<SiteVerse>(FALLBACK_VERSE)
  const [open, setOpen] = useState(true)

  useEffect(() => {
    let active = true
    loadContent().then((blocks) => {
      const v = pickVerseOfDay(blocks)
      if (active && v) setVerse(v)
    })
    return () => {
      active = false
    }
  }, [])

  return (
    <section className="rounded-2xl border border-cyan-100 dark:border-cyan-500/20 bg-cyan-50/60 dark:bg-cyan-500/5 p-4 mb-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
          <span className="font-semibold text-gray-900 dark:text-white">Versículo del día</span>
        </div>
        {collapsible && (
          <button
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? 'Ocultar versículo' : 'Mostrar versículo'}
            className="w-8 h-8 flex items-center justify-center rounded-full text-gray-500 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <ChevronDown
              className={`w-5 h-5 transition-transform ${open ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {open && (
        <blockquote className="mt-3">
          <p className="text-gray-700 dark:text-slate-200 italic leading-relaxed">
            “{verse.text}”
          </p>
          <cite className="mt-2 block not-italic text-sm font-semibold text-cyan-700 dark:text-cyan-400">
            — {verse.ref}
          </cite>
        </blockquote>
      )}
    </section>
  )
}
