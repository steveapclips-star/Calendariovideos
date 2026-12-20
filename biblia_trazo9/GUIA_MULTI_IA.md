# Guía de Relevo Multi-IA — Cómo Usar 3 IAs sin Chocar

> Esta guía permite que **tú y tus 2 IAs clonadas** creen videos nuevos en paralelo y que **todos aparezcan automáticamente en su día exacto del calendario**, sin Supabase y sin sobreescribir el trabajo de la otra.

---

## 1. Regla de Oro Anti-Colisión

**1 video = 2 archivos nuevos independientes** (ninguna IA debe editar el archivo de otra IA):

1. **Paquete visual exclusivo**: `src/engine/scenePacks/<nombre>Pack.ts` (con 8 escenarios nuevos y literales usando las 5 capas de `RECETARIO_ESCENARIOS.md` y el personaje principal `drawProfileCharacter` **100% intacto**).
2. **Ficha independiente del episodio**: `src/data/episodes/<nombre>_diaXX.ts` exportando:
   ```ts
   export const episode: CalendarDay = { ... };
   ```
   Trazo9 detecta **automáticamente** cada archivo nuevo dentro de `src/data/episodes/` al abrir o recargar la app, lo ubica en su `day` exacto y conserva tus métricas, capturas, links y notas locales en **IndexedDB**.

> **Único archivo pequeño a tocar para activar el pack visual**: inscribir el nuevo pack en `src/engine/scenePacks/index.ts` (1 línea) y añadir sus IDs a `StoryBackdrop` en `src/types/studio.ts` + `BACKDROP_PREVIEW` en `src/data/calendarStorage.ts` + registrar los IDs en `biblia_trazo9/RECETARIO_ESCENARIOS.md`.

---

## 2. Reparto Paralelo (Ejemplo Semana 1)

- **IA #1 (días impares)**: Día 23 Jordan (`jordanPack.ts` + `jordan_dia23.ts`), Día 25 Stallone, Día 27 Keanu.
- **IA #2 (días pares)**: Día 24 Kobe (`kobePack.ts` + `kobe_dia24.ts`), Día 26 Jim Carrey, Día 28 Eminem.
- **IA principal / tú**: revisas en `Estudio 9:16`, pegas el MP3 de ElevenLabs, exportas MP4, publicas y actualizas `BITACORA_APRENDIZAJES.md`.

---

## 3. Prompt Listo para Copiar en IA #1 o IA #2

```text
Antes de escribir código, lee:
1. biblia_trazo9/BIBLIA_TRAZO9.md
2. biblia_trazo9/RECETARIO_ESCENARIOS.md
3. biblia_trazo9/MANUAL_VIRALIDAD.md
4. biblia_trazo9/BITACORA_APRENDIZAJES.md (si existe)

Encargo: crea el episodio del DÍA [XX] ([NOMBRE DEL PROTAGONISTA]).
Requisitos obligatorios:
- NO modifiques el personaje principal (!isGhost) ni los videos anteriores.
- NO recicles ningún fondo ya listado en RECETARIO_ESCENARIOS.md.
- Crea 8 escenarios nuevos y literales en src/engine/scenePacks/[id]Pack.ts usando las 5 capas cinematográficas y una tríada de color propia.
- Crea la ficha independiente src/data/episodes/[id]_dia[XX].ts exportando `export const episode: CalendarDay`.
- Incluye guion viral de 40–60 s (hook en 1.5 s, bucle abierto, cambio visual cada 3.5–5 s, cierre íntimo sin pedir likes), 3 descripciones (corta, media, larga) y 4–5 hashtags.
- Al terminar, registra los 8 nuevos IDs en RECETARIO_ESCENARIOS.md y verifica que `tsc --noEmit` pase sin errores.
```

---

## 4. Opción Alternativa para Chats Web sin Acceso al Repo

Si usas una IA en navegador que no edita tus archivos directamente, pídele el episodio en **JSON** (formato `CalendarDay`) y súbelo en **Calendario → Importar video**. Se coloca solo en su día sin borrar los demás videos.
