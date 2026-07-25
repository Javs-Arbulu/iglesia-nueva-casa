import type { SiteVerse } from '@/services/content'

// El texto de los versículos lo provee api.bible y lo guarda el cron en la BD
// (content_blocks → 'verse_of_day'). Este es solo el fallback por si aún no hay
// dato (primer arranque o falla del cron), para que la tarjeta nunca salga vacía.
export const FALLBACK_VERSE: SiteVerse = {
  ref: 'Juan 3:16',
  text: 'Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.',
}
