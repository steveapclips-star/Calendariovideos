# Biblia Maestra de Trazo9

> Fuente única de verdad del proyecto **Trazo9**. Antes de modificar la interfaz, las escenas, los personajes, el motor de audio o los prompts del servidor, consulta y respeta cada regla de este documento.

---

## 1. Diseño Visual de la App (Obsidiana + Lima Eléctrico)

- **Fondo global**: `#09090B` (obsidiana mate).
- **Paneles y barra lateral**: `#121215` con borde fino `1px` (`rgba(255,255,255,0.08)` / `#232329`).
- **Campos e inputs**: `#1A1A1F` (elevación única, sin tarjetas anidadas).
- **Acento primario**: `#C8FF00` (lima eléctrico, hover `#D8FF3D`) con texto `#09090B` en botones principales, contorno del día seleccionado en el calendario, línea del gráfico real y pista de audio en el timeline.
- **Estados semánticos discretos**:
  - `Publicado`: esmeralda `#22C55E`
  - `Listo`: azul cielo `#38BDF8`
  - `Audio`: ámbar `#F59E0B`
  - `Idea`: gris zinc `#A1A1AA`
- **Tipografía**: `Plus Jakarta Sans` para estructura y lectura; `JetBrains Mono` con `tabular-nums` para fechas, duraciones, códigos de tiempo, conteos y almacenamiento.
- **Limpieza absoluta**:
  - Cero botones comerciales de relleno (*Enterprise, Pricing, Offers, créditos falsos*).
  - Cero métricas inventadas ni telemetría decorativa.
  - Cero etiquetas pill saturadas o puntos decorativos innecesarios.
  - Controles siempre en una sola línea (`whitespace-nowrap`).
- **4 Vistas principales** (modo 100% local · **0 cuota IA** dentro de la app):
  1. `Calendario` (inicio): cuadrícula mensual de 30 días, conmutador `Mes / Semana / Lista`, filtro por estado, borde lima en el día activo y mini vista atmosférica por escenario.
  2. `Resumen`: KPIs 100% reales de `localStorage` (días creados, con audio, duración promedio, uso real en KB / 5 MB), distribución real por estado/pilar y tabla de próximos días.
  3. `Estudio 9:16`: lienzo vertical en vivo `1080×1920`, cola de tarjetas de escena a la derecha, **edición aislada por escena con candado de duración activo por defecto** (jamás desincroniza las demás escenas) y línea de tiempo multipista inferior (`Escenas`, `Voz / MP3` con onda real en lima, `Subtítulos` palabra por palabra).
  4. `Análisis` (reemplaza a *Explorar*): inicia **únicamente con `La herida de Cristiano`** y cero datos inventados. Registra **métricas oficiales reales** por plataforma — **YouTube Shorts** (`Se quedaron viendo %`, `Duración prom. vista`, `% promedio visto`, `Subs`), **TikTok Studio** (`Tiempo total reprod.`, `Video completo %`, `Guardados`, `Compartidos`), **Instagram Reels Insights** (`Skip rate 3 s`, `Tiempo total reprod.`, `Guardados`, `Compartidos / Envíos`) — más **capturas de retención comprimidas en local** (arrastrar, subir o pegar `Ctrl+V` con visor ampliable), veredicto (`En prueba / Repetir formato / Descartar`) y notas personales.
- **Flujo de creación**: las ideas, búsqueda web verificada, guiones y sincronización fina de ElevenLabs se hacen **en chat** y se cargan directo al calendario local (sin botones de IA que consuman cuota dentro de la interfaz).

---

## 2. Contrato Sagrado de Personajes y Objetos (NO ROMPER)

1. **Personaje principal INTOCABLE**:
   - **JAMÁS** modificar la rama normal (`!isGhost`) del personaje en `drawProfileCharacter`, `drawEditorialFace` ni `drawBackViewCharacter`.
   - Estilo fijo siempre: `style: "cine_perfil"`, `characterStyle: "cine_perfil"`, `eyeStyle: "ninguno"`, `outlineWeight: "ninguno"`.
2. **Fantasma / Recuerdo luminoso (`isGhost`)**:
   - Paleta champagne-dorado translúcida (o violeta / cian según atmósfera), chispas ascendentes sutiles, rim light suave y silueta de cabello limpia.
3. **Elementos prohibidos en el lienzo 9:16**:
   - **NO** dibujar barra/línea azul de progreso en la parte superior del video.
   - **NO** dibujar ondas de micrófono curvas azules, lágrimas celestes tipo línea, garabatos enredados sobre la cabeza ni anillos de radar concéntricos.
4. **Consistencia estricta de objetos únicos**:
   - Un objeto explícito (incluyendo `'ninguno'`, `'fuego'`, `'reloj'`, `'estrella'`) **NUNCA** se reemplaza por palabras sueltas de la narración.
   - **Trofeo**: modelo metálico único y detallado (`drawDetailedTrophy`). En `podio`, solo se muestra sobre el pedestal si el personaje NO lo sostiene en la mano. En la narración, `trofeo` aparece solo en la escena cumbre de premio/podio.
   - **Micrófono**: en `escenario`, el atril queda vacío si el personaje ya sostiene el micrófono en la mano.
   - **Teléfono**: no forzar `'telefono'` en `mesa_cena`.
5. **Rendimiento en vivo**:
   - **PROHIBIDO** usar `ctx.filter = 'blur(...)'` por cuadro sobre multitudes o decenas de siluetas (ejemplo: `alfombra_roja` usa gradientes atmosféricos de opacidad con costo cero para mantener FPS fluidos en vista previa).

---

## 3. Catálogo de Entornos y Coherencia Literal

Antes de asignar cada escena, validar: *"Si apagas el volumen, ¿se entiende qué ocurre en esa frase?"*
- **Prohibido repetir el mismo `backdrop` en dos escenas consecutivas.**
- Mapa obligatorio:
  - Estadio / partido / afición / gol → `estadio`
  - Infancia / origen humilde / entrenar de noche → `cancha_noche`
  - Viajar / maletas / irse con rabia / ciudad → `calle` o `mochila_peso`
  - Fama / cámaras / abucheos / críticas → `alfombra_roja` (multitud masiva de paparazzi y flashes) o `rueda_prensa`
  - Concierto / cantar / miles de luces → `escenario`
  - Premio / récord / victoria / celebrar → `podio`
  - Desvelo / hotel / celular / madrugada → `cama_telefono`
  - Duda sobre sí mismo / miedo a fallar → `espejo_noche`
  - Calma / amigos / soltar pantallas → `mesa_cena`
  - Punto de quiebre / nuevo inicio / despedida → `puerta_luz`
  - Reflexión / moraleja silenciosa → `ventana_lluvia`
  - Trabajar / escribir de noche → `escritorio_noche`
  - Lujo / éxito silencioso → `mansion` o `penthouse`
- **Vestuario real (`outfit`)**:
  - `futbol` (con dorsal real en `jerseyNumberA`, ej. `"7"` Cristiano, `"10"` Messi, `"23"` Jordan)
  - `gala` (cantantes, actores, premios)
  - `ejecutivo` (empresarios, fundadores)
  - `casual` (hoodie urbano, creadores)
  - `novela` (abrigo largo, relato dramático)
- **Tarjetitas (`bubble`)**: dejar **75% a 85% de las escenas completamente limpias** (`bubble: ""`). Máximo 1 o 2 overlays en todo el Short y nunca seguidos (`STAT:0->5|...`, `BAT:24->4`, `!~...`, `TAG:...`).
- **Cámara**: alternar siempre (`zoom-in`, `zoom-out`, `punch-zoom`, `impacto`, `paneo-izq`, `paneo-der`, `enfoqueA`, `enfoqueB`) sin repetir en escenas seguidas.

---

## 4. Fórmula de Guiones, 3 Descripciones y Hashtags

### Guion para ElevenLabs (40–60 s exactos)
- **Ritmo medido**: **~2.95 palabras/segundo**, frases cortas de **10 a 13 palabras**.
- **Prohibido hablar como profesor**: nunca decir *"en psicología esto se llama"*, *"sesgo cognitivo"*, *"psicólogos explican"* ni definiciones académicas. Lenguaje simple, cercano y humano.
- **Estructura en 4 tiempos** (sin etiquetas, corchetes, emojis ni acotaciones):
  1. **Hook brutal (3–4 s, 10–12 palabras)**: el momento más tenso, humano o inesperado.
  2. **Desarrollo emocional (cuerpo principal)**: montaña rusa de emociones (tristeza, rabia, soledad, esperanza, alivio, orgullo).
  3. **Moraleja corta (~4 s, 10–12 palabras)**: una sola frase directa y memorable.
  4. **Pregunta final identificable (~2 s, 4–7 palabras)**: NO pedir *"comenta"*, *"sígueme"* ni *"dale like"*. Cierra con una pregunta íntima que haga al espectador verse reflejado (ej. *¿Alguna vez quisiste rendirte en silencio?*).

### 3 Descripciones de YouTube + 4–5 Hashtags por Video
Cada día del calendario incluye 3 variantes listas para copiar con sus **4–5 hashtags** relevantes:
1. **Corta**: 1–2 líneas directas + pregunta identificable + 4–5 hashtags.
2. **Media**: resumen humano del conflicto + moraleja breve + pregunta final + 4–5 hashtags.
3. **Larga**: micro-historia emotiva del protagonista y cómo conecta con la vida diaria + cierre reflexivo + 4–5 hashtags.

---

## 5. Audio ElevenLabs, Sincronización y Cero Cuota

- **Velocidad natural 1.00×**: jamás acelerar con pitch artificial.
- **Recorte de silencios local (0 cuota IA)**: análisis RMS en navegador (Web Audio API) preservando respiros naturales (~45–65 ms de margen) y micro-fundidos de 4 ms para evitar clics.
- **Alineación palabra por palabra (`wordTimings`)**: cada palabra se revela/subraya sobre el lienzo en su instante real de voz dentro de la escena.
- **Exportación MP4 (0 cuota IA)**: render cuadro por cuadro offline en navegador (WebCodecs + `mp4-muxer`), sin lag ni pérdida de sincronía aunque la vista previa baje de FPS.

---

## 6. Operación Cero-Setup, Multi-IA y Memoria Portable (`.md`)

- **Cero Supabase / cero nube externa**: todo vive en **IndexedDB local** del navegador (con respaldo JSON descargable y limpieza segura de publicados antiguos que nunca borra videos marcados como `repetir` ni tus próximos 7 días).
- **Sincronización automática entre 3 IAs**: cada video nuevo se crea como **2 archivos independientes** (`src/engine/scenePacks/<id>Pack.ts` + `src/data/episodes/<id>_diaXX.ts`). Trazo9 detecta automáticamente cada ficha nueva al recargar y la ubica en su fecha del calendario sin chocar ni borrar tus métricas locales.
- **Carpeta de memoria (`biblia_trazo9/`)**:
  - `BIBLIA_TRAZO9.md` — reglas sagradas del personaje, audio y estilo.
  - `RECETARIO_ESCENARIOS.md` — receta de 5 capas cinematográficas y registro anti-reciclaje.
  - `MANUAL_VIRALIDAD.md` — 5 reglas de retención, metas reales y colchón semanal.
  - `GUIA_MULTI_IA.md` — reparto paralelo y prompt listo para copiar en IA #1 e IA #2.
  - `BITACORA_APRENDIZAJES.md` — ranking y notas reales exportadas desde **Análisis → Exportar aprendizajes (.md)**.
- **Flujo semanal**: Planear 7 videos (+2 de reserva) → Repartir días a IA #1 e IA #2 → Recargar Trazo9 (se sincronizan solos) → Subir MP3 ElevenLabs → Exportar MP4 → Publicar y pegar link/métricas en `Análisis` → Exportar `BITACORA_APRENDIZAJES.md`.

---

## 7. Checklist de Verificación antes de Cerrar Cambios

- [ ] El personaje principal (`!isGhost`) sigue 100% intacto.
- [ ] Cada video nuevo usa su propio paquete en `/src/engine/scenePacks/` sin reciclar escenarios ajenos.
- [ ] El episodio nuevo se creó como ficha independiente en `src/data/episodes/`.
- [ ] No existe barra azul superior ni líneas/ondas azules flotantes sobre el video.
- [ ] No hay trofeos, balones ni micrófonos duplicados en ninguna escena.
- [ ] `alfombra_roja` se ve multitudinaria y corre fluida (sin `ctx.filter`).
- [ ] El cierre es una pregunta identificable corta (sin pedir likes, seguir ni comentar).
- [ ] Cada día del calendario tiene guion, 3 descripciones (`corta`, `media`, `larga`), 4–5 hashtags, escenas y estado editable.
- [ ] Compilación y chequeo de tipos (`tsc --noEmit`) pasan sin errores.
