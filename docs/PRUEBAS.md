# Pruebas de Basket Stats

> Última actualización: 2026-11-25 · **218 pruebas automáticas, todas en verde.**
>
> Criterio: todo lo que se puede comprobar en el portátil se prueba automáticamente. A mano solo quedan
> las cosas que dependen del móvil de verdad: la cámara, el reloj real, el vídeo, el menú Compartir y cómo se ve.

---

## 1. Cómo se ejecutan

```powershell
npm test            # todas, una vez (~15 s)
npm run test:watch  # se repiten solas al guardar
```

Desde las herramientas de Claude: `npx.cmd jest`.

| Pieza | Para qué |
|---|---|
| **Jest 30 + `jest-expo`** | Ejecutar las pruebas (`package.json` → `"jest"`). |
| **sql.js** | SQLite **real**, compilado para el portátil. El código de `src/db` se prueba tal cual, con migraciones, claves foráneas y borrados en cascada (`test-utils/sqlite.ts`). |
| **@testing-library/react-native 14** | Dibujar las **pantallas reales** y pulsar botones como el usuario. |
| `jest.setup.tsx` | Sustituye lo nativo (BD, navegación, PDF, Compartir, cámara, iconos, SVG) por versiones de prueba. |
| `test-utils/` | Generador de jugadas, datos de ejemplo (equipo + 8 jugadores + partido) y utilidades de pantalla. **No** son pruebas. |

Reglas: las pruebas van en `__tests__/` con el nombre `<tema>-test.ts(x)`. **Nunca dentro de `src/app/`**, porque allí cada archivo es una pantalla.

---

## 2. Pruebas automáticas (218)

### Lógica pura (cálculos y reglas)

| Archivo | Nº | Qué comprueba |
|---|---|---|
| `engine-test.ts` | 27 | **Motor de cálculo.** Puntos y tiros, rival por dorsal, rebotes/asistencias/pérdidas/robos/tapones/faltas, parciales, faltas de equipo (las prórrogas cuentan como el 4º cuarto), tiempos muertos, orden de las jugadas, rachas, mayor ventaja, cambios de líder. **Minutos** por tramos entre cambios: fin de periodo, periodo sin cierre, partido en curso, prórrogas de 5 min, cambios con el reloj parado. **+/- y quintetos.** Mapa de tiro. Fórmulas: valoración FEB, posesiones, eFG%, TS%, sumar y promediar. Avanzadas que **respetan lo registrado** (rival solo marcador, plantilla Básico). |
| `catalog-test.ts` | 14 | **Lista de estadísticas.** Básico, Completo y a la carta (los tiros siempre activos). **Dependencias**: sin pérdidas no hay posesiones; sin cambios no hay minutos; rival solo marcador → sin DRtg ni % de rebote ofensivo. Textos de jugadas, reloj (décimas en el último minuto) y nombres de periodo. |
| `live-test.ts` | 20 | **Lógica del directo.** El reloj descuenta el tiempo real aunque se cierre la app, nunca baja de cero, se para y se ajusta a mano. Estado: marcador, quinteto en pista, faltas personales, del rival y de equipo del periodo, periodo cerrado, dorsales rivales usados, últimas jugadas. Bonus desde la 4ª falta. Qué toca al acabar un periodo (siguiente / prórroga / fin). Cambios válidos. Orden para insertar jugadas olvidadas. |
| `season-analysis-test.ts` | 20 | **Temporada**: balance, racha, jugadores (partidos jugados con y sin cambios), quintetos sumados, estadísticas comunes. **Análisis automático**: rebote ofensivo (con "en las derrotas os pasa en el X%"), tiros libres, triples, pérdidas, parcial en contra, ventaja desperdiciada, eliminado por faltas, máximo anotador, banquillo, juego de pase, mejor quinteto, orden de las frases, temas a trabajar. **Análisis de temporada**: victorias frente a derrotas y máximo anotador. |
| `features-test.ts` | 33 | **Cancha**: triple o no, zonas (pintura, media, triple esquina/frontal), tiros por zona. **Columnas** de la tabla según lo registrado (y totales/promedios). **PDF** de partido, jugador, temporada y plantilla (HTML correcto y protegido contra caracteres raros). **Imagen** del resultado. **Comparar temporadas.** Marcador acumulado. **Ejercicios**: completos, hay para cada objetivo, filtros. **Planificador**: calentamiento al principio, parte final al final, no se pasa del tiempo, prioriza objetivos, respeta la asistencia, sin repetir. **Vídeo**: reconoce enlaces de YouTube/Drive/archivo/mp4, sincronización y saltos. |
| `dates-test.ts` | 19 | Fechas dd/mm/aaaa (bisiestos, días imposibles), edad, horas, máscaras de escritura. |
| `seasons-test.ts` | 10 | Temporada actual (desde julio cuenta la siguiente), formato `2026/27`, años seguidos, siguiente temporada. |
| `text-test.ts` | 10 | Comparar sin tildes ni mayúsculas, iniciales del escudo, nombre corto del jugador. |
| `validation-test.ts` | 8 | Dorsal (0, 00, 1–99), altura y peso, PIN, color del texto sobre el color del equipo. |
| `matchRules-test.ts` | 9 | Convocatoria (mínimo 5, aviso con más de 12), quinteto de 5, formato del partido, victoria/derrota/empate. |

### Base de datos real (sql.js)

| Archivo | Nº | Qué comprueba |
|---|---|---|
| `db-test.ts` | 21 | **Migraciones**: BD nueva en versión 3 con todas las tablas; abrir dos veces no rompe nada; **un usuario con datos de la versión 1 los conserva**. Equipos y ajustes. **Borrar equipo borra todo lo que cuelga** (temporadas, jugadores, partidos, jugadas, entrenamientos) y devuelve las imágenes. Borrar todos los datos. Plantilla por dorsal (0, 00…). Dorsal ocupado. Editar jugador. **Dar de baja y recuperar con su dorsal.** Borrar jugador. Temporadas (copiar a los que siguen, historial, borrar). Preparar/editar partido. Empezar (reanudar no duplica). **El marcador se recalcula al añadir, corregir y borrar jugadas.** Hora real de cada jugada. Reloj, periodos, prórroga, fin y reabrir. **Partido completo → estadísticas del partido, de la temporada y del jugador.** Listas y próximo partido. Vídeo. Entrenamientos. |

### Pantallas (pantalla real + BD real, pulsando botones)

| Archivo | Nº | Qué comprueba |
|---|---|---|
| `screen-live-test.tsx` | 13 | **Partido en directo**: 5 titulares, reloj y marcador. Jugador → canasta → mapa de tiro → se guarda y sube el marcador. **Asistencia a un toque.** Acciones bloqueadas sin jugador. **Rebote a un toque** (también para el rival). Deshacer. Rival como equipo, **jugador a jugador (pide dorsal)** y **solo marcador (+1/+2/+3)**. **Cambios.** Reloj (arrancar/parar se guarda). Terminar cuarto → empezar el siguiente. **Finalizar → resumen.** Solo salen los botones de lo que se registra. |
| `screen-flows-test.tsx` | 14 | **Preparar partido**: sin rival no avanza; flujo completo hasta **empezar** (abre el directo); sin quinteto vuelve al paso con el problema; guardar para más tarde; a la carta avisa de lo que se pierde. **Nuevo jugador**: obligatorios, dorsal repetido, guardar varios seguidos. **Resumen**: resultado, análisis, tablas, rival, mapa de tiro y **PDF compartido**. **Jugada a jugada**: corregir una canasta recalcula el marcador; añadir una jugada olvidada. **Estadísticas** con datos reales. **Plantilla**: recuperar a un jugador. **Nueva temporada.** **Planificar entrenamiento.** **Imagen del resultado** compartida. **Ficha del jugador** con partido a partido y PDF. |

> La prueba de **dar de baja** encontró un fallo real (se perdía el dorsal del jugador) y quedó corregido antes de llegar al móvil.

---

## 3. Pruebas manuales (solo lo que necesita un móvil de verdad)

Tras actualizar: `npx expo start --clear` y abrir en Expo Go. Hazlo una vez en **iPhone** y otra en **Android**.

1. [ ] **Se ve bien**: recorre las pestañas, un partido en directo y un resumen. Nada cortado ni solapado (en tablet, nada estirado).
2. [ ] **Mapa de tiro**: en un tiro de campo, toca la cancha. El punto naranja sale **justo donde tocas**.
3. [ ] **Reloj real**: arráncalo y comprueba que corre. Desde el menú → "Ajustar reloj", déjalo en pocos segundos y comprueba que al llegar a 0 se para solo y aparece "Fin del cuarto".
4. [ ] **Cerrar la app con el reloj en marcha**: ciérrala del todo, espera un minuto y ábrela desde Partidos. El reloj ha seguido descontando.
5. [ ] **Pantalla encendida**: durante el partido en directo la pantalla no se apaga sola.
6. [ ] **PDF**: desde un resumen, "Informe PDF del partido". Se abre el menú Compartir y el PDF se ve bien, con el escudo si lo tienes.
7. [ ] **Imagen del resultado**: compártela (por ejemplo, contigo mismo por WhatsApp) y comprueba que se ve bien.
8. [ ] **Vídeo**: pega un enlace de YouTube de un partido (puede ser oculto). Se reproduce dentro de la app y, tras sincronizar, tocar una jugada salta a su momento. Prueba también "Vídeo del móvil".
9. [ ] **Foto de jugador** con la cámara y con la galería.

Si algo falla, dime en qué número y qué ves.
