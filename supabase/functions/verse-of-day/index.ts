// ============================================================================
// Edge Function: verse-of-day
// Elige el versículo del día (índice por fecha), trae el TEXTO de api.bible y
// lo guarda en content_blocks (clave 'verse_of_day'). El frontend lee de ahí,
// así nunca llama a la API directamente.
//
// Secretos requeridos (supabase secrets set …):
//   API_BIBLE_KEY   → tu API key de api.bible
//   BIBLE_ID        → id de la Biblia (ej. Reina Valera 1909) en api.bible
//   CRON_SECRET     → secreto compartido con el cron (protege el endpoint)
// (SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY los inyecta Supabase.)
//
// Desplegar:  supabase functions deploy verse-of-day --no-verify-jwt
// ============================================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Catálogo de referencias (IDs de api.bible USFM). El texto NO se guarda aquí:
// lo resuelve la API. Ampliar = agregar { id, ref }. Rangos: BOOK.C.V-BOOK.C.V
const CATALOG: { id: string; ref: string }[] = [
  { id: 'JHN.3.16', ref: 'Juan 3:16' },
  { id: 'PSA.23.1', ref: 'Salmos 23:1' },
  { id: 'PHP.4.13', ref: 'Filipenses 4:13' },
  { id: 'PRO.3.5-PRO.3.6', ref: 'Proverbios 3:5-6' },
  { id: 'JOS.1.9', ref: 'Josué 1:9' },
  { id: 'ROM.8.28', ref: 'Romanos 8:28' },
  { id: 'PHP.4.6', ref: 'Filipenses 4:6' },
  { id: '1PE.5.7', ref: '1 Pedro 5:7' },
  { id: 'MAT.11.28', ref: 'Mateo 11:28' },
  { id: 'MAT.6.33', ref: 'Mateo 6:33' },
  { id: 'PRO.16.9', ref: 'Proverbios 16:9' },
  { id: 'PSA.119.105', ref: 'Salmos 119:105' },
  { id: 'EXO.14.14', ref: 'Éxodo 14:14' },
  { id: 'ISA.40.31', ref: 'Isaías 40:31' },
  { id: 'ISA.41.10', ref: 'Isaías 41:10' },
  { id: 'PRO.18.10', ref: 'Proverbios 18:10' },
  { id: 'PSA.118.24', ref: 'Salmos 118:24' },
  { id: 'PSA.37.5', ref: 'Salmos 37:5' },
  { id: 'JER.33.3', ref: 'Jeremías 33:3' },
  { id: 'JER.29.11', ref: 'Jeremías 29:11' },
  { id: '2CO.12.9', ref: '2 Corintios 12:9' },
  { id: '2CO.5.17', ref: '2 Corintios 5:17' },
  { id: 'JHN.8.32', ref: 'Juan 8:32' },
  { id: 'JHN.14.6', ref: 'Juan 14:6' },
  { id: 'JHN.14.27', ref: 'Juan 14:27' },
  { id: 'JHN.10.10', ref: 'Juan 10:10' },
  { id: 'COL.3.23', ref: 'Colosenses 3:23' },
  { id: 'PSA.103.2', ref: 'Salmos 103:2' },
  { id: 'PSA.34.18', ref: 'Salmos 34:18' },
  { id: 'PSA.34.8', ref: 'Salmos 34:8' },
  { id: 'PSA.37.4', ref: 'Salmos 37:4' },
  { id: 'PSA.27.1', ref: 'Salmos 27:1' },
  { id: 'PSA.46.1', ref: 'Salmos 46:1' },
  { id: 'PSA.46.10', ref: 'Salmos 46:10' },
  { id: 'PSA.4.8', ref: 'Salmos 4:8' },
  { id: 'PSA.23.4', ref: 'Salmos 23:4' },
  { id: 'PRO.16.3', ref: 'Proverbios 16:3' },
  { id: 'PRO.1.7', ref: 'Proverbios 1:7' },
  { id: 'PRO.15.1', ref: 'Proverbios 15:1' },
  { id: 'PRO.22.6', ref: 'Proverbios 22:6' },
  { id: 'PRO.16.16', ref: 'Proverbios 16:16' },
  { id: 'ECC.3.1', ref: 'Eclesiastés 3:1' },
  { id: '1CO.13.13', ref: '1 Corintios 13:13' },
  { id: '1CO.13.4', ref: '1 Corintios 13:4' },
  { id: 'MRK.11.24', ref: 'Marcos 11:24' },
  { id: 'MAT.7.7', ref: 'Mateo 7:7' },
  { id: 'MAT.18.20', ref: 'Mateo 18:20' },
  { id: 'MAT.5.16', ref: 'Mateo 5:16' },
  { id: 'EPH.2.8', ref: 'Efesios 2:8' },
  { id: 'EPH.4.29', ref: 'Efesios 4:29' },
  { id: 'EPH.4.32', ref: 'Efesios 4:32' },
  { id: 'HEB.13.5', ref: 'Hebreos 13:5' },
  { id: 'HEB.11.1', ref: 'Hebreos 11:1' },
  { id: 'HEB.13.8', ref: 'Hebreos 13:8' },
  { id: '1JN.5.14', ref: '1 Juan 5:14' },
  { id: '1JN.4.18', ref: '1 Juan 4:18' },
  { id: '1JN.4.7', ref: '1 Juan 4:7' },
  { id: '1JN.1.9', ref: '1 Juan 1:9' },
  { id: 'REV.3.20', ref: 'Apocalipsis 3:20' },
  { id: 'REV.21.4', ref: 'Apocalipsis 21:4' },
  { id: 'PHP.4.7', ref: 'Filipenses 4:7' },
  { id: 'PHP.4.4', ref: 'Filipenses 4:4' },
  { id: 'PHP.4.19', ref: 'Filipenses 4:19' },
  { id: 'PHP.4.8', ref: 'Filipenses 4:8' },
  { id: 'COL.3.16', ref: 'Colosenses 3:16' },
  { id: '1TH.5.16-1TH.5.18', ref: '1 Tesalonicenses 5:16-18' },
  { id: '1TH.5.24', ref: '1 Tesalonicenses 5:24' },
  { id: '2TI.1.7', ref: '2 Timoteo 1:7' },
  { id: '2TI.3.16', ref: '2 Timoteo 3:16' },
  { id: '2TI.4.7', ref: '2 Timoteo 4:7' },
  { id: '1PE.5.6', ref: '1 Pedro 5:6' },
  { id: '1PE.2.9', ref: '1 Pedro 2:9' },
  { id: '1PE.2.24-1PE.2.25', ref: '1 Pedro 2:24-25' },
  { id: 'JAS.1.5', ref: 'Santiago 1:5' },
  { id: 'JAS.4.7', ref: 'Santiago 4:7' },
  { id: 'JAS.4.8', ref: 'Santiago 4:8' },
  { id: 'ISA.55.6', ref: 'Isaías 55:6' },
  { id: 'ISA.55.9', ref: 'Isaías 55:9' },
  { id: 'ISA.43.19', ref: 'Isaías 43:19' },
  { id: 'LAM.3.22-LAM.3.23', ref: 'Lamentaciones 3:22-23' },
  { id: 'PSA.145.18', ref: 'Salmos 145:18' },
  { id: 'PSA.34.15', ref: 'Salmos 34:15' },
  { id: 'PSA.1.1', ref: 'Salmos 1:1' },
  { id: 'PSA.55.22', ref: 'Salmos 55:22' },
  { id: 'PSA.105.4', ref: 'Salmos 105:4' },
  { id: 'PSA.90.12', ref: 'Salmos 90:12' },
  { id: 'PSA.91.1', ref: 'Salmos 91:1' },
  { id: 'PSA.91.5', ref: 'Salmos 91:5' },
  { id: 'PSA.51.10', ref: 'Salmos 51:10' },
  { id: 'PSA.27.14', ref: 'Salmos 27:14' },
  { id: 'PSA.138.8', ref: 'Salmos 138:8' },
  { id: 'PSA.96.1', ref: 'Salmos 96:1' },
  { id: 'PSA.100.2', ref: 'Salmos 100:2' },
  { id: 'PSA.84.10', ref: 'Salmos 84:10' },
  { id: 'PSA.100.3', ref: 'Salmos 100:3' },
  { id: 'PSA.37.7', ref: 'Salmos 37:7' },
  { id: 'PSA.19.1', ref: 'Salmos 19:1' },
  { id: 'ROM.12.2', ref: 'Romanos 12:2' },
  { id: 'ROM.12.15', ref: 'Romanos 12:15' },
  { id: 'ROM.12.21', ref: 'Romanos 12:21' },
  { id: 'ROM.6.23', ref: 'Romanos 6:23' },
  { id: 'ROM.8.1', ref: 'Romanos 8:1' },
  { id: 'ROM.8.31', ref: 'Romanos 8:31' },
  { id: '2CO.4.16', ref: '2 Corintios 4:16' },
  { id: '2CO.5.7', ref: '2 Corintios 5:7' },
  { id: '2CO.9.7', ref: '2 Corintios 9:7' },
  { id: 'GAL.5.22-GAL.5.23', ref: 'Gálatas 5:22-23' },
  { id: 'GAL.6.9', ref: 'Gálatas 6:9' },
  { id: 'GAL.2.20', ref: 'Gálatas 2:20' },
  { id: 'PRO.4.23', ref: 'Proverbios 4:23' },
  { id: 'PRO.10.22', ref: 'Proverbios 10:22' },
  { id: 'PRO.17.17', ref: 'Proverbios 17:17' },
  { id: 'PRO.27.17', ref: 'Proverbios 27:17' },
  { id: 'PRO.16.18', ref: 'Proverbios 16:18' },
  { id: 'PRO.13.20', ref: 'Proverbios 13:20' },
  { id: 'PSA.112.9', ref: 'Salmos 112:9' },
  { id: 'MAT.5.3', ref: 'Mateo 5:3' },
  { id: 'MAT.5.6', ref: 'Mateo 5:6' },
  { id: 'MAT.22.37', ref: 'Mateo 22:37' },
  { id: 'LUK.6.31', ref: 'Lucas 6:31' },
  { id: 'LUK.1.37', ref: 'Lucas 1:37' },
  { id: 'JHN.1.1', ref: 'Juan 1:1' },
  { id: 'JHN.8.12', ref: 'Juan 8:12' },
  { id: 'JHN.15.4', ref: 'Juan 15:4' },
  { id: 'JHN.13.35', ref: 'Juan 13:35' },
  { id: 'JHN.16.33', ref: 'Juan 16:33' },
  { id: 'PSA.121.1-PSA.121.2', ref: 'Salmos 121:1-2' },
  { id: 'PSA.139.14', ref: 'Salmos 139:14' },
  { id: 'PSA.133.1', ref: 'Salmos 133:1' },
  { id: 'PSA.73.26', ref: 'Salmos 73:26' },
  { id: 'PSA.143.8', ref: 'Salmos 143:8' },
  { id: 'PSA.32.8', ref: 'Salmos 32:8' },
  { id: 'ISA.26.3', ref: 'Isaías 26:3' },
  { id: 'ISA.53.5', ref: 'Isaías 53:5' },
  { id: 'ISA.9.6', ref: 'Isaías 9:6' },
  { id: 'JER.17.7', ref: 'Jeremías 17:7' },
  { id: 'MIC.6.8', ref: 'Miqueas 6:8' },
  { id: 'ZEP.3.17', ref: 'Sofonías 3:17' },
  { id: 'NAM.1.7', ref: 'Nahúm 1:7' },
  { id: 'DEU.31.6', ref: 'Deuteronomio 31:6' },
  { id: 'GEN.1.1', ref: 'Génesis 1:1' },
  { id: 'NUM.6.24-NUM.6.26', ref: 'Números 6:24-26' },
  { id: '2CH.7.14', ref: '2 Crónicas 7:14' },
  { id: 'NEH.8.10', ref: 'Nehemías 8:10' },
  { id: 'MAT.6.34', ref: 'Mateo 6:34' },
  { id: 'MAT.28.19', ref: 'Mateo 28:19' },
  { id: 'LUK.6.38', ref: 'Lucas 6:38' },
  { id: 'ACT.1.8', ref: 'Hechos 1:8' },
  { id: 'ACT.16.31', ref: 'Hechos 16:31' },
  { id: 'ROM.5.8', ref: 'Romanos 5:8' },
  { id: 'ROM.10.9', ref: 'Romanos 10:9' },
  { id: '1CO.10.13', ref: '1 Corintios 10:13' },
  { id: '1CO.16.14', ref: '1 Corintios 16:14' },
  { id: 'EPH.6.10', ref: 'Efesios 6:10' },
  { id: 'EPH.3.20', ref: 'Efesios 3:20' },
  { id: 'COL.3.2', ref: 'Colosenses 3:2' },
  { id: '1TI.4.12', ref: '1 Timoteo 4:12' },
  { id: 'HEB.4.16', ref: 'Hebreos 4:16' },
  { id: 'HEB.12.1-HEB.12.2', ref: 'Hebreos 12:1-2' },
  { id: 'JAS.1.22', ref: 'Santiago 1:22' },
  { id: '1PE.3.15', ref: '1 Pedro 3:15' },
  { id: '1JN.4.19', ref: '1 Juan 4:19' },
  { id: 'REV.21.5', ref: 'Apocalipsis 21:5' },
]

Deno.serve(async (req) => {
  // Protección: el cron debe enviar el header x-cron-secret.
  const secret = Deno.env.get('CRON_SECRET')
  if (secret && req.headers.get('x-cron-secret') !== secret) {
    return new Response('unauthorized', { status: 401 })
  }

  const apiKey = Deno.env.get('API_BIBLE_KEY')
  const bibleId = Deno.env.get('BIBLE_ID')
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRole = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!apiKey || !bibleId || !supabaseUrl || !serviceRole) {
    return new Response('missing env', { status: 500 })
  }

  // Versículo del día: índice estable por fecha, recorre toda la lista.
  const now = new Date()
  const epoch = Date.UTC(2024, 0, 1)
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const days = Math.floor((today - epoch) / 86_400_000)
  const item = CATALOG[((days % CATALOG.length) + CATALOG.length) % CATALOG.length]

  // Texto desde api.bible (endpoint de passages, admite versículo o rango).
  const url =
    `https://api.scripture.api.bible/v1/bibles/${bibleId}/passages/${item.id}` +
    `?content-type=text&include-notes=false&include-titles=false` +
    `&include-chapter-numbers=false&include-verse-numbers=false&include-verse-spans=false`

  const resp = await fetch(url, { headers: { 'api-key': apiKey } })
  if (!resp.ok) {
    return new Response(`api.bible ${resp.status}: ${await resp.text()}`, { status: 502 })
  }
  const json = await resp.json()
  const text = String(json?.data?.content ?? '').replace(/\s+/g, ' ').trim()
  const ref = String(json?.data?.reference ?? item.ref)
  if (!text) return new Response('empty content', { status: 502 })

  // Guarda en content_blocks (service role → salta RLS).
  const supabase = createClient(supabaseUrl, serviceRole)
  const value = { ref, text, date: now.toISOString().slice(0, 10) }
  const { error } = await supabase
    .from('content_blocks')
    .upsert({ key: 'verse_of_day', value, updated_at: new Date().toISOString() })
  if (error) return new Response(error.message, { status: 500 })

  return new Response(JSON.stringify({ ok: true, ...value }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
