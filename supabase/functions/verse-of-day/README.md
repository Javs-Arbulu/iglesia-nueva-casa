# verse-of-day — versículo del día (api.bible → content_blocks)

Un cron diario invoca esta Edge Function, que elige el versículo del día,
trae el texto de **api.bible** y lo guarda en `content_blocks` (clave
`verse_of_day`). El frontend lee de ahí; nunca llama a la API.

> Hacer TODO esto en **cada** proyecto Supabase (dev y prod).

## 1. Secretos de la función
```bash
supabase secrets set \
  API_BIBLE_KEY="tu_api_key" \
  BIBLE_ID="id_de_la_biblia" \
  CRON_SECRET="una_cadena_larga_secreta"
```
- **BIBLE_ID**: el id de la versión en api.bible (ej. Reina Valera 1909). Lo
  encuentras en tu panel de api.bible / `GET /v1/bibles`.
- `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta Supabase (no los pongas).

## 2. Desplegar la función
```bash
supabase functions deploy verse-of-day --no-verify-jwt
```
Se protege con el header `x-cron-secret` (no con JWT).

## 3. Sembrar una vez (manual, para no esperar al cron)
```bash
curl -X POST "https://<REF>.supabase.co/functions/v1/verse-of-day" \
  -H "x-cron-secret: <CRON_SECRET>"
```
Debe responder `{ "ok": true, "ref": "...", "text": "..." }`.

## 4. Cron diario (SQL)
Requiere extensiones **pg_cron** y **pg_net** (Database → Extensions).
```sql
select cron.schedule(
  'verse-of-day-daily',
  '0 10 * * *',            -- 10:00 UTC (~5:00 a. m. Lima)
  $$
  select net.http_post(
    url := 'https://<REF>.supabase.co/functions/v1/verse-of-day',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', '<CRON_SECRET>'
    )
  );
  $$
);
```
Para quitarlo: `select cron.unschedule('verse-of-day-daily');`

## Notas
- **Atribución:** api.bible suele requerir mostrar la versión usada. La tarjeta
  muestra la referencia; si tu licencia lo exige, añade el nombre de la versión.
- **Ampliar versículos:** agrega `{ id, ref }` al `CATALOG` en `index.ts` y
  vuelve a desplegar. Rango: `BOOK.C.V-BOOK.C.V`.
- **Fallback:** si `content_blocks.verse_of_day` no existe aún, el frontend
  muestra `FALLBACK_VERSE` (Juan 3:16).
