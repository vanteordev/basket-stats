# Pruebas de Basket Stats

> Dos tipos de pruebas:
> 1. **Pruebas unitarias automáticas** (Jest): comprueban la lógica pura (fechas, validaciones, temporadas, reglas del partido…). Se ejecutan en el portátil en segundos.
> 2. **Pruebas manuales en dispositivo**: recorrer las pantallas en el móvil/tablet (iOS y Android) siguiendo la lista de abajo.
>
> Última actualización: 2026-11-25 · **56 pruebas unitarias, todas en verde.**

---

## 1. Pruebas unitarias automáticas

### Cómo ejecutarlas

```powershell
npm test            # una vez
npm run test:watch  # se repiten solas al guardar cambios
```

Desde las herramientas de Claude: `npx.cmd jest`.

- Las pruebas están en la carpeta `__tests__/` de la raíz (**nunca dentro de `src/app/`**: allí todo archivo es una pantalla).
- Nombre de archivo: `<tema>-test.ts`. Configuración: `"jest": { "preset": "jest-expo" }` en `package.json` (Jest 30, requerido por SDK 58).
- Solo se prueba lógica **pura** (`src/lib/*`). Las pantallas se prueban a mano (ver §2). Más adelante se puede valorar Maestro (pruebas de pantallas automáticas, lo que recomienda Expo).

### Listado (56 pruebas en 5 archivos)

#### `__tests__/dates-test.ts` — fechas y horas (`src/lib/dates.ts`) · 19 pruebas
| Grupo | Qué comprueba |
|---|---|
| `parseDisplayDate` | Convierte `29/11/2026` → `2026-11-29` · admite `5/3/2010` y espacios · 29 de febrero solo en bisiestos · rechaza días/meses imposibles (31/04, 00/01, mes 13) · rechaza formatos incorrectos y años fuera de 1900–2100 |
| `formatDisplayDate` / `toIsoDate` / `formatMatchDate` | ISO → `dd/mm/aaaa` · vacío sin fecha · ida y vuelta sin pérdidas · fecha local con ceros · día de la semana (`sáb 28/11/2026`) |
| `ageOn` | Edad cumplida · aún no ha cumplido si el cumpleaños es más tarde · el mismo día ya cumple · sin fecha o fecha futura → nada |
| `isValidTime` | Acepta `00:00`, `9:05`, `18:30`, `23:59` · rechaza `24:00`, `18:60`, `1830`, vacío, letras |
| Máscaras | `2911` → `29/11`, `29112026` → `29/11/2026` · ignora letras y corta a 8 cifras · `1830` → `18:30` |

#### `__tests__/seasons-test.ts` — temporadas (`src/lib/seasons.ts`) · 10 pruebas
| Grupo | Qué comprueba |
|---|---|
| `seasonName` | `2026` → `2026/27`, `2009` → `2009/10` · cambio de siglo `2099/00` |
| `currentSeason` | Noviembre → la que empezó ese año · marzo → la del año anterior · 30 de junio todavía la anterior y 1 de julio ya la nueva |
| `parseSeason` | Acepta `2026/27` (con espacios) · rechaza años no consecutivos (`2026/29`) · rechaza formatos incorrectos |
| `nextSeason` | Propone la siguiente a la más reciente · sin temporadas, la actual |

#### `__tests__/text-test.ts` — textos (`src/lib/text.ts`) · 10 pruebas
| Grupo | Qué comprueba |
|---|---|
| `normalizeForCompare` | Ignora mayúsculas, tildes y espacios (confirmar borrados escribiendo el nombre) · distingue textos distintos · la ñ se compara como n |
| `teamInitials` | Inicial de hasta 3 palabras (`CBA`) · una palabra → 3 letras (`EST`) · sin nombre → nada |
| Nombres de jugador | Nombre completo · nombre corto `Juan G.` · el apodo tiene prioridad · sin apellidos ni apodo |

#### `__tests__/validation-test.ts` — validaciones (`src/lib/validation.ts`, `src/lib/colors.ts`) · 8 pruebas
| Grupo | Qué comprueba |
|---|---|
| `isValidJerseyNumber` | Acepta 0, 00 y 1–99 · rechaza `07`, `100`, negativos, vacío, letras y decimales |
| `parseMeasure` | Vacío → válido sin valor · número dentro de rango · fuera de rango / decimal / texto → error |
| `isValidPin` | Exactamente 4 cifras |
| `readableTextColor` | Texto oscuro sobre blanco/amarillo · blanco sobre azul marino/rojo |

#### `__tests__/matchRules-test.ts` — reglas del partido (`src/lib/matchRules.ts`) · 9 pruebas
| Grupo | Qué comprueba |
|---|---|
| `validateLineup` | 10 convocados + 5 titulares → OK · menos de 5 convocados → error · más de 12 → solo aviso · quinteto incompleto → error con cuántos lleva · titular no convocado → error |
| Formato | Por defecto 4 × 10 con prórroga de 5 · `parseFormatNumber` valida enteros en rango |
| `matchOutcome` | Victoria / derrota / empate · sin marcador → nada |

---

## 2. Pruebas manuales en dispositivo (navegación de todas las pantallas)

Hacerlas en **iOS y Android** (móvil y, si se puede, tablet). Tras actualizar el código: `npx expo start --clear`.

> **Ojo:** la base de datos pasa a la **versión 2** (jugadores, plantillas por temporada y partidos). Los equipos que ya tengas se conservan; la migración es automática al abrir.

### Primer uso (sin equipos)
- [ ] Carga → Bienvenida (3 diapositivas, "Saltar") → ¿Cómo quieres empezar?
- [ ] "Restaurar una copia de seguridad" → pantalla **Restaurar copia** (sin aviso de equipos existentes) → "Elegir archivo de copia" muestra "Próximamente" → atrás.
- [ ] "Crear mi equipo" → formulario → ¡Equipo creado! → **"Añadir jugadores"** abre **Nuevo jugador**. Al volver atrás se llega al **Inicio** del equipo (no a "¡Equipo creado!").

### Plantilla y jugadores (pantallas 1, 2 y 3)
- [ ] Plantilla vacía: mensaje de "Aún no hay jugadores".
- [ ] Añadir jugador: nombre y dorsal obligatorios (probar a guardar vacío) · dorsal `07` o `100` → error · fecha `31/02/2010` → error · altura `90` → error.
- [ ] Dorsal repetido en la misma temporada → error "ya lo lleva otro jugador".
- [ ] "Guardar y añadir otro" deja el formulario limpio y muestra "✅ Añadidos: …"; "Guardar y terminar" vuelve a la plantilla.
- [ ] Foto con cámara (pide permiso la primera vez) y con galería; "Quitar".
- [ ] La plantilla sale ordenada por dorsal (0, 00, 1, 2… 99) con foto o círculo con el número.
- [ ] Tocar jugador → **Ficha**: dorsal, nombre, apodo, posición · edad, botones Editar / Ficha PDF / Compartir (estos dos: "Próximamente"), estadísticas con "—", mapa de tiro, partido a partido vacío, datos, notas e historial.
- [ ] Editar → cambiar datos → guardar → la ficha se actualiza.
- [ ] Editar → "Dar de baja en esta temporada" → vuelve a la ficha con aviso "No está en la plantilla" → en Plantilla aparece en "Otros jugadores del equipo" → "Recuperar" lo devuelve con su dorsal (si el dorsal está ocupado, pide elegir otro).
- [ ] Editar → "Borrar jugador" → hay que escribir su nombre → vuelve a la Plantilla y ya no está.

### Partidos (pantallas 4 y 5)
- [ ] Partidos vacío: "Todavía no hay partidos" y balance "0 jugados · 0 V – 0 D".
- [ ] **Primera vez** "Nuevo partido" (desde Inicio o Partidos) → **paywall** de Suscripción ("Para registrar partidos necesitas la suscripción"). "Ahora no" vuelve atrás; "Empieza tu mes gratis" (simulado) lleva a preparar el partido. Las siguientes veces va directo.
- [ ] Paso 1 Datos: rival obligatorio, fecha precargada con hoy, hora opcional (máscara `18:30`), local/visitante, tipo, pabellón.
- [ ] Paso 2 Convocatoria: con ≤12 jugadores vienen todos marcados · Todos / Ninguno · con >12 aparece aviso · "Añadir jugador a la plantilla" y al volver el nuevo aparece en la lista sin perder lo rellenado.
- [ ] Paso 3 Quinteto: máximo 5 (los demás se apagan) · quitar a alguien de la convocatoria lo quita del quinteto.
- [ ] Paso 4 Opciones: registro del rival (3 opciones), estadísticas Básico / Completo / A la carta ("Elegir estadísticas…" → Próximamente), formato editable + "Restablecer 4 × 10", vídeo (Próximamente, v2).
- [ ] Los números de paso de arriba permiten saltar entre pasos; "Siguiente" valida el paso.
- [ ] "Guardar para más tarde" → el partido aparece como **Pendiente** en Partidos y como **Próximo partido** en Inicio.
- [ ] Tocar un partido pendiente → "Editar partido" con todo cargado · "Borrar partido" (paso 4).
- [ ] "Empezar partido" con errores → salta al primer paso con problemas · sin errores → pantalla provisional "Partido en directo vs …"; atrás vuelve a las pestañas.
- [ ] Filtros Todos / Pendientes / Jugados.

### Temporadas (pantalla 6)
- [ ] Desde Plantilla ("Temporadas") o Ajustes → Temporadas: lista con jugadores y partidos de cada una; la actual marcada.
- [ ] "Nueva temporada": propone la siguiente (p. ej. 2027/28) · rechaza `2027/29` y una que ya exista · lista "¿Quién sigue?" con todos marcados · crear → pasa a verse la nueva y la plantilla tiene solo los que siguen (con su dorsal); los demás están en "Otros jugadores del equipo".
- [ ] Tocar otra temporada → la cabecera, Plantilla, Partidos y Estadísticas muestran esa temporada.
- [ ] Con 2+ temporadas, en Partidos y Estadísticas aparecen chips para cambiar de temporada.
- [ ] Borrar temporada (papelera, escribiendo su nombre) → si era la que se veía, pasa a la más reciente.

### Ajustes (pantallas 7–11)
- [ ] **Copia de seguridad**: "Última copia: Nunca" · Crear copia → Próximamente · Restaurar una copia → pantalla Restaurar (con aviso rojo de que sustituye los equipos actuales) · interruptor de recordatorio (se recuerda al salir y volver) · guía paso a paso desplegable.
- [ ] **Bloqueo**: aviso "en preparación" · activar el interruptor abre **Crear PIN** (escribir 4 cifras, repetir; si no coinciden, error y se empieza de nuevo) · opciones apagadas hasta activar · "Ver la pantalla de desbloqueo" (escudo + teclado; botón de huella → Próximamente; "¿Has olvidado el PIN?").
- [ ] **Privacidad**: textos · "Cambiar permisos en los ajustes del móvil" abre los ajustes del sistema · Política/Condiciones → Próximamente · **Borrar todos los datos** (escribir BORRAR) → vuelve a "¿Cómo quieres empezar?" sin equipos.
- [ ] **Suscripción** (desde Ajustes): estado "Sin suscripción" o "Prueba gratuita desde…" (simulada) · "Reiniciar simulación (pruebas)" · Restaurar compras / Gestionar → Próximamente · Privacidad abre su pantalla.
- [ ] Ayuda, Contacto, Valorar → Próximamente · "Ver otra vez la bienvenida" → al terminar vuelve a Ajustes (no al primer uso) · versión de la app abajo.

### Estadísticas (pantalla 12)
- [ ] Vistas Equipo / Jugadores / Quintetos / Análisis.
- [ ] Equipo: balance, por partido, tiro y avanzadas con "—" · botones de evolución, mapa de tiro y comparar → Próximamente.
- [ ] Jugadores: tabla con la plantilla, orden (chips) · tocar un jugador abre su ficha.
- [ ] Quintetos y Análisis: explicación + ejemplo · "Ejercicios recomendados" → Próximamente (v2).
- [ ] "📄 Informe" → Próximamente.

### Generales
- [ ] Botón "atrás" (flecha y gesto/botón físico de Android) en todas las pantallas nuevas.
- [ ] El teclado no tapa los campos en los formularios (jugador, partido, temporada).
- [ ] En tablet el contenido no se estira (ancho máximo centrado).
