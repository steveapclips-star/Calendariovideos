# Recetario Visual Anti-Reciclaje — Trazo9

> Este archivo guarda el **CÓMO** construir escenarios de cine únicos para cada video sin repetir fondos de videos anteriores ni tocar jamás al personaje principal.
> No usamos Supabase ni nube externa: **la receta vive aquí**, el **dibujo vive en paquetes modulares de código** (`src/engine/scenePacks/`), y tus métricas, capturas y links se guardan en **IndexedDB local** del navegador.

---

## 1. La Receta Inmutable de 5 Capas (para TODO video nuevo)

Cada escena nueva en un paquete exclusivo (`src/engine/scenePacks/<persona>Pack.ts`) debe construirse con estas **5 capas**:

1. **Cielo / Fondo Atmosférico (depth 0)**: gradiente vertical cinematográfico adaptado al momento emocional (frío azul-pizarra para duda/clínica, ámbar cálido para mesa/logro, índigo nocturno para sacrificio).
2. **Arquitectura o Horizonte Distante (depth 1)**: siluetas simples y limpias que ubiquen el lugar exacto **sin texto ni logotipos con copyright** (ej. gradas altas, ventanal de aeropuerto, rejas de club, pared de ladrillo).
3. **Plano Medio Literal de la Frase (depth 2)**: el elemento que hace que, **incluso con el volumen apagado**, se entienda qué se está contando (regla médica `1.40 m`, jeringa/frasco en mesa de noche, servilleta escrita, tablero `ROS → BCN`, etc.).
4. **Personaje Principal Sagrado (`drawProfileCharacter`, `!isGhost`) + Fantasma Opcional**:
   - **INTOCABLE**: siempre importar y llamar `drawProfileCharacter` desde `cinemaProfileRenderer.ts`. Nunca cambiar su silueta, cara, proporciones ni estilo `cine_perfil` (`eyeStyle: "ninguno"`, `outlineWeight: "ninguno"`).
   - Solo cambian **el color del uniforme/ropa, dorsal (`jerseyNumberA`), pose, emoción y el color del recuerdo (`dorado`, `cian` o `violeta`)**.
5. **Luz Volumétrica, Utilería Única y Primer Plano (depth 3)**:
   - Un haz lateral/superior suave + partículas sutiles (`drawAmbientMotes` o confeti geométrico sin `ctx.filter`).
   - **Consistencia de utilería**: jamás duplicar trofeo, balón o micrófono en la misma escena.
   - **PROHIBIDO**: `ctx.filter = 'blur(...)'` sobre multitudes, barra azul superior de progreso, líneas/ondas celestes flotantes o saturación de burbujas (mínimo **80% de las escenas con `bubble: ""`**).

---

## 2. Regla Anti-Reciclaje Obligatoria

Antes de crear cualquier video nuevo:
1. Revisar la tabla inferior (**Registro de Escenarios Ya Usados**).
2. **Prohibido repetir `backdrop` entre videos distintos de la misma semana** (y prohibido repetir el mismo `backdrop` en dos escenas consecutivas).
3. Crear un archivo dedicado `src/engine/scenePacks/<id>Pack.ts` con **8 escenarios nuevos y literales** para esa historia, exportarlo e inscribirlo en `src/engine/scenePacks/index.ts`.
4. Registrar aquí los nuevos IDs para que el siguiente video tampoco los recicle.

---

## 3. Registro Vivo de Escenarios Asignados

### Pack Clásico · Día 21 — *La herida de Cristiano* (dorsal `7`, rojo, fantasma `dorado`)
- `estadio` — Estadio nocturno lleno
- `cancha_noche` — Cancha de barrio en Madeira
- `calle` — Calle al atardecer con maleta
- `alfombra_roja` — Multitud paparazzi y flashes
- `podio` — Podio con trofeo único (`STAT:0->5|Balones de Oro`)
- `ventana_lluvia` — Ventana nocturna lluviosa (moraleja)
- `puerta_luz` — Puerta abierta con haz cálido (pregunta final)

### Pack Exclusivo Messi · Día 22 — *La servilleta de Messi* (dorsal `10`, azul, fantasma `cian`)
- `messi_consultorio` — Consultorio clínico con regla de estatura marcando `1.40 m`
- `messi_rosario_noche` — Dormitorio humilde de noche en Rosario, frasco y jeringa, alcancía
- `messi_porton_river` — Rejas monumentales de club al atardecer y factura médica caída
- `messi_cafe_servilleta` — Mesa cálida de café en Barcelona con espresso, pluma y **la servilleta escrita**
- `messi_aeropuerto` — Sala de embarque nocturna, tablero `ROS → BCN` y silueta de avión en pista
- `messi_camp_nou` — Túnel azulgrana abriéndose hacia gradas altas y reflectores
- `messi_mundial_podio` — Celebración celeste-blanco-dorada con confeti y podio (`STAT:0->8|Balones de Oro`)
- `messi_mural_amanecer` — Pared de barrio al amanecer con horizonte abierto y balón gastado

### Próximos Packs Reservados (Semana 1 — por construir cuando se aprueben)
- **Día 23 · Michael Jordan** (`jordan_*` — vestuario con lista en pared, puerta cuarto juvenil, cancha solo de verano, estadio arena, podio dorsal 23)
- **Día 24 · Kobe Bryant** (`kobe_*` — tablero playoffs UTC, avión nocturno, gimnasio de preparatoria 4 AM, amanecer exterior, podio dorsal 8/24)
- **Día 25 · Sylvester Stallone** (`stallone_*` — acera fría NYC con perro, departamento con máquina de escribir, escritorio de rechazo en estudio, escalinata famosa, estreno de gala)
- **Día 26 · Jim Carrey** (`carrey_*` — furgoneta estacionada de noche, fábrica/trapeador, colina Mulholland con vista nocturna, cheque escrito a mano `$10,000,000`, escenario/alfombra)
- **Día 27 · Keanu Reeves** (`keanu_*` — pasillo de hospital cálido, banco solitario de parque, calle lluviosa bajo farola, alfombra discreta, puerta con luz)
- **Día 28 · Eminem** (`eminem_*` — sótano Detroit con libreta, mostrador de tienda con discos apilados, cabina casera de grabación, club subterráneo batalla rap, escenario multitudinario)
