import { getSupabase } from '@/services/supabase'
import { CHURCH_INFO } from '@/lib/constants'

export interface Announcement {
  enabled: boolean
  text: string
  link: string | null
  /** Duración de una vuelta de la marquesina, en segundos (menor = más rápido). */
  speed: number
}

export interface Schedule {
  name: string
  day: string
  time: string
}

export interface ContactContent {
  address: string
  city: string
  schedules: Schedule[]
}

/** Una imagen editable del sitio (URL en Storage + texto alternativo). */
export interface SiteImage {
  url: string
  alt: string
}

/**
 * Imágenes del sitio administrables. Cualquier campo en null significa "usar la
 * imagen por defecto" (el import fijo del componente); nunca se rompe nada.
 */
export interface SiteMedia {
  hero: SiteImage | null
  volunteering: SiteImage | null
  nosotros: SiteImage | null
  carousel: SiteImage[] | null
}

/** Máximo de imágenes del carrusel del inicio. */
export const CAROUSEL_MAX = 6

/** Versículo del día (lo escribe el cron/Edge Function en content_blocks). */
export interface SiteVerse {
  ref: string
  text: string
  date?: string
}

const DEFAULT_ANNOUNCEMENT: Announcement = { enabled: false, text: '', link: null, speed: 20 }
const DEFAULT_CONTACT: ContactContent = {
  address: CHURCH_INFO.address,
  city: CHURCH_INFO.city,
  schedules: CHURCH_INFO.schedules.map((s) => ({ ...s })),
}

let cache: Promise<Record<string, unknown>> | null = null

async function fetchBlocks(): Promise<Record<string, unknown>> {
  try {
    const { data, error } = await getSupabase()
      .from('content_blocks')
      .select('key, value')
    if (error) throw error
    const map: Record<string, unknown> = {}
    for (const row of (data ?? []) as { key: string; value: unknown }[]) {
      map[row.key] = row.value
    }
    return map
  } catch (err) {
    console.error('No se pudo cargar el contenido:', err)
    return {}
  }
}

/** Carga (cacheada) de todos los bloques de contenido. */
export function loadContent(force = false): Promise<Record<string, unknown>> {
  if (!cache || force) cache = fetchBlocks()
  return cache
}

export function pickAnnouncement(blocks: Record<string, unknown>): Announcement {
  const a = { ...DEFAULT_ANNOUNCEMENT, ...((blocks.announcement as object) ?? {}) }
  // La velocidad debe ser un número > 0; si no, cae al valor por defecto.
  const speed = Number(a.speed)
  a.speed = Number.isFinite(speed) && speed > 0 ? speed : DEFAULT_ANNOUNCEMENT.speed
  return a
}

export function pickContact(blocks: Record<string, unknown>): ContactContent {
  const c = (blocks.contact as Partial<ContactContent>) ?? {}
  return {
    address: c.address ?? DEFAULT_CONTACT.address,
    city: c.city ?? DEFAULT_CONTACT.city,
    schedules:
      c.schedules && c.schedules.length > 0
        ? c.schedules
        : DEFAULT_CONTACT.schedules,
  }
}

/**
 * Overrides de imágenes del sitio. Cada campo ausente queda en null → el
 * componente usa su imagen por defecto (import fijo).
 */
export function pickSiteMedia(blocks: Record<string, unknown>): SiteMedia {
  const m = (blocks.site_media as Partial<SiteMedia>) ?? {}
  const carousel =
    Array.isArray(m.carousel) && m.carousel.length > 0
      ? m.carousel.slice(0, CAROUSEL_MAX)
      : null
  return {
    hero: m.hero ?? null,
    volunteering: m.volunteering ?? null,
    nosotros: m.nosotros ?? null,
    carousel,
  }
}

/** Versículo del día guardado; null si aún no se ha generado. */
export function pickVerseOfDay(blocks: Record<string, unknown>): SiteVerse | null {
  const v = blocks.verse_of_day as Partial<SiteVerse> | undefined
  if (v && typeof v.text === 'string' && v.text.trim()) {
    return { ref: v.ref ?? '', text: v.text, date: v.date }
  }
  return null
}

export const defaults = {
  announcement: DEFAULT_ANNOUNCEMENT,
  contact: DEFAULT_CONTACT,
}

/** Guarda (upsert) un bloque y limpia la caché. */
export async function saveBlock(key: string, value: unknown): Promise<void> {
  const { error } = await getSupabase()
    .from('content_blocks')
    .upsert({ key, value, updated_at: new Date().toISOString() })
  if (error) throw error
  cache = null
}
