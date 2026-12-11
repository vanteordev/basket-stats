# Pruebas de Basket Stats

> Última actualización: 2026-12-11 (comparar con una referencia y puntos débiles) · **340 pruebas automáticas, todas en verde.**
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
| `jest.setup.tsx` | Sustituye lo nativo (BD, navegación, PDF, Compartir, cámara, iconos, SVG) por versiones de prueba. El llavero, Face ID/huella, el selector de archivos y el sistema de archivos se simulan **en memoria**. |
| `test-utils/` | Generador de jugadas, datos de ejemplo (equipo + 8 jugadores + partido) y utilidades de pantalla. **No** son pruebas. |

Reglas: las pruebas van en `__tests__/` con el nombre `<tema>-test.ts(x)`. **Nunca dentro de `src/app/`**, porque allí cada archivo es una pantalla.

---

## 2. Pruebas automáticas (340)

### Lógica pura (cálculos y reglas)

| Archivo | Nº | Qué comprueba |
|---|---|---|
| `engine-test.ts` | 27 | **Motor de cálculo.** Puntos y tiros, rival por dorsal, rebotes/asistencias/pérdidas/robos/tapones/faltas, parciales, faltas de equipo (las prórrogas cuentan como el 4º cuarto), tiempos muertos, orden de las jugadas, rachas, mayor ventaja, cambios de líder. **Minutos** por tramos entre cambios: fin de periodo, periodo sin cierre, partido en curso, prórrogas de 5 min, cambios con el reloj parado. **+/- y quintetos.** Mapa de tiro. Fórmulas: valoración FEB, posesiones, eFG%, TS%, sumar y promediar. Avanzadas que **respetan lo registrado** (rival solo marcador, plantilla Básico). |
| `catalog-test.ts` | 14 | **Lista de estadísticas.** Básico, Completo y a la carta (los tiros siempre activos). **Dependencias**: sin pérdidas no hay posesiones; sin cambios no hay minutos; rival solo marcador → sin DRtg ni % de rebote ofensivo. Textos de jugadas, reloj (décimas en el último minuto) y nombres de periodo. |
| `live-test.ts` | 24 | **Lógica del directo.** El reloj descuenta el tiempo real aunque se cierre la app, nunca baja de cero, se para y se ajusta a mano. Estado: marcador, quinteto en pista, faltas personales, del rival y de equipo del periodo, periodo cerrado, dorsales rivales usados, últimas jugadas. Bonus desde la 4ª falta. Qué toca al acabar un periodo (siguiente / prórroga / fin). Cambios válidos. Orden para insertar jugadas olvidadas. **Salto inicial** (solo al principio), **tiempo muerto pendiente**, **técnicas y antideportivas** (cuentan como faltas; la del banquillo no) y **descalificación FIBA**. |
| `reference-test.ts` | 10 | **Comparar con una referencia** (PROYECTO.md §15): por zonas (porcentaje, referencia, diferencia y nivel, pocos tiros), sin mapa de tiro (de 2, triples y libres), frontera del umbral, referencia con pocos tiros. **Puntos débiles**: como mucho 3 frases ordenadas con cifras reales, frente a la temporada anterior, sin nada por debajo o sin muestra, diferencias con signo. **Temporada anterior** de la lista. |
| `season-analysis-test.ts` | 20 | **Temporada**: balance, racha, jugadores (partidos jugados con y sin cambios), quintetos sumados, estadísticas comunes. **Análisis automático**: rebote ofensivo (con "en las derrotas os pasa en el X%"), tiros libres, triples, pérdidas, parcial en contra, ventaja desperdiciada, eliminado por faltas, máximo anotador, banquillo, juego de pase, mejor quinteto, orden de las frases, temas a trabajar. **Análisis de temporada**: victorias frente a derrotas y máximo anotador. |
| `features-test.ts` | 40 | **Cancha**: triple o no, zonas (pintura, media, triple esquina/frontal), tiros por zona. **Columnas** de la tabla según lo registrado (y totales/promedios). **PDF** de partido, jugador, temporada y plantilla (HTML correcto y protegido contra caracteres raros). **Imagen** del resultado. **Comparar temporadas.** Marcador acumulado. **Ejercicios**: completos, hay para cada objetivo, filtros. **Planificador**: calentamiento al principio, parte final al final, no se pasa del tiempo, prioriza objetivos, respeta la asistencia, sin repetir. **Calentamientos y material**: hay 20 o más, todos de prevención o con balón y con fuente; el material pedido (y "picas o vallas"), los balones, lo guardado; la biblioteca filtra por material y fase; el plan empieza con un bloque de prevención y otro con balón, usa solo el material que hay y "Otra propuesta" cambia la combinación. **Vídeo**: reconoce enlaces de YouTube/Drive/archivo/mp4, sincronización y saltos. |
| `full-court-test.ts` | 7 | **Campo completo del directo**: pantalla ↔ campo en horizontal y vertical (ida y vuelta); en vertical nuestra canasta arriba; toques fuera se quedan en la línea; el ancho se dibuja un 10 % mayor pero el 2/3 se calcula con medidas reales (triple de esquina); cada mitad es de quien ataca y se guarda como media cancha de siempre; **2 o 3 y de qué equipo** según dónde se toque (y coincide con la regla de siempre); **cambio de canasta en el descanso** (y prórrogas). |
| `lock-test.ts` | 11 | **Bloqueo.** Cuándo se vuelve a pedir el PIN (Al salir / 1 / 5 / 15 min). Esperas tras 5 fallos (30 s → 15 min). La cámara, Compartir… no cuentan como salir. **PIN en el llavero**: crear, comprobar, cambiar, quitar, opciones. El PIN nunca se guarda tal cual. Un PIN de una instalación anterior no bloquea. Los fallos se recuerdan y se reinician. |
| `charts-test.ts` | 9 | **Gráficas**: anillos de tiro (aciertos, intentos, %, sin intentos "—"), el arco justo, reparto de puntos que suma el total, comparativa solo con lo registrado (y nada si del rival solo hay marcador), anotadores ordenados. **En los PDF**: anillo, reparto, comparativa, ranking y columnas (verde/rojo); el informe del partido, la ficha y la temporada llevan sus gráficas, en orden cronológico. |
| `legal-test.ts` | 15 | **Textos legales**: datos del titular pendientes (y sin "pendiente" cuando están); privacidad con la información básica primero, responsable, datos solo en el dispositivo, menores de 14, YouTube (API Services, cookies, enlaces), derechos y AEPD; condiciones con la suscripción (prueba, renovación, 24 h), consumidor (desistimiento, garantía, tribunales del domicilio, sin ODR), YouTube y términos mínimos de Apple; Markdown. **Ayuda**: preguntas completas y buscador sin tildes. **Contactar** (asunto y versiones) y **valorar** (App Store con write-review, Google Play, sin ficha). **Imagen**: derrota en grises neutros aunque el equipo sea rojo; **jugador destacado por valoración** (no por puntos) y del rival solo por dorsal. |
| `theme-test.ts` | 3 | **Estilo de la app**: la letra se ajusta a la escala de Apple sin tocar las cifras grandes; las tarjetas pierden el borde y los botones con borde grueso lo conservan; colores Apple en claro con el acento naranja. |
| `dates-test.ts` | 19 | Fechas dd/mm/aaaa (bisiestos, días imposibles), edad, horas, máscaras de escritura. |
| `seasons-test.ts` | 10 | Temporada actual (desde julio cuenta la siguiente), formato `2026/27`, años seguidos, siguiente temporada. |
| `text-test.ts` | 10 | Comparar sin tildes ni mayúsculas, iniciales del escudo, nombre corto del jugador. |
| `validation-test.ts` | 8 | Dorsal (0, 00, 1–99), altura y peso, PIN, color del texto sobre el color del equipo. |
| `matchRules-test.ts` | 9 | Convocatoria (mínimo 5, aviso con más de 12), quinteto de 5, formato del partido, victoria/derrota/empate. |

### Base de datos real (sql.js)

| Archivo | Nº | Qué comprueba |
|---|---|---|
| `db-test.ts` | 21 | **Migraciones**: BD nueva en versión 3 con todas las tablas; abrir dos veces no rompe nada; **un usuario con datos de la versión 1 los conserva**. Equipos y ajustes. **Borrar equipo borra todo lo que cuelga** (temporadas, jugadores, partidos, jugadas, entrenamientos) y devuelve las imágenes. Borrar todos los datos. Plantilla por dorsal (0, 00…). Dorsal ocupado. Editar jugador. **Dar de baja y recuperar con su dorsal.** Borrar jugador. Temporadas (copiar a los que siguen, historial, borrar). Preparar/editar partido. Empezar (reanudar no duplica). **El marcador se recalcula al añadir, corregir y borrar jugadas.** Hora real de cada jugada. Reloj, periodos, prórroga, fin y reabrir. **Partido completo → estadísticas del partido, de la temporada y del jugador.** Listas y próximo partido. Vídeo. Entrenamientos. |
| `backup-test.ts` | 15 | **Copia de seguridad.**<br>Rutas de las fotos: se encuentran aunque cambie la carpeta de la app en iPhone.<br>Archivo: nombre, rechaza lo que no es una copia, lo dañado y lo de versiones más nuevas; resumen.<br>Recordatorio: 15 días, nunca hecha, apagado, "Ahora no".<br>Con la BD real:<br>• lleva todas las tablas y fotos, y no el PIN ni la prueba;<br>• **crear → borrar todo → restaurar deja todo igual**, con las fotos;<br>• restaurar sustituye lo que había, conserva el PIN y borra las fotos sobrantes;<br>• **una copia de una versión anterior se restaura**;<br>• **si falla a medias, los datos de antes quedan intactos**;<br>• compartir apunta la fecha;<br>• elegir el archivo (cancelado, válido o no válido). |

### Pantallas (pantalla real + BD real, pulsando botones)

| Archivo | Nº | Qué comprueba |
|---|---|---|
| `screen-live-test.tsx` | 23 | **Partido en directo** (campo completo, se simula el toque en el campo):<br>• 5 titulares, reloj, marcador y quién ataca cada canasta;<br>• **campo → jugador → Anotado** guarda la canasta de 2 con su posición y propone la **asistencia**;<br>• **triple detectado por la app**, mover el punto tocando otro sitio, **Quitar punto**;<br>• **Fallado → rebote** (rival, fuera, propio) y **el panel se cierra solo**;<br>• tiros libres y acciones (bloqueadas sin jugador); deshacer;<br>• rival como equipo, **jugador a jugador (dorsal, a un toque los usados)** y **solo marcador** (solo Anotado y +1 TL);<br>• **⇄ cambiar de lado**; cambios; reloj; fin de cuarto (no deja apuntar) y siguiente; finalizar → resumen;<br>• solo los botones de lo que se registra;<br>• **en horizontal (tablet)** igual;<br>• **salto inicial** tapa la pantalla y al marcarlo arranca el reloj (o "Empezar sin indicarlo");<br>• **tiempo muerto**: para el reloj, "Partido pausado" no deja tocar nada, "Reanudar" lo arranca; quitarlo por error; sigue en pausa al volver a abrir;<br>• **técnica y antideportiva** (una de cada = DESC) y **técnica al banquillo**. |
| `screen-flows-test.tsx` | 22 | **Preparar partido**: sin rival no avanza; flujo completo hasta **empezar** (abre el directo); sin quinteto vuelve al paso con el problema; guardar para más tarde; a la carta avisa de lo que se pierde. **Nuevo jugador**: obligatorios, dorsal repetido, guardar varios seguidos. **Resumen**: resultado, análisis, **gráficas** (anillos, reparto, comparativa, anotadores), tablas, rival, mapa de tiro y **PDF compartido** con gráficas. **Jugada a jugada**: corregir una canasta recalcula el marcador; añadir una jugada olvidada. **Estadísticas** con datos reales. **Plantilla**: recuperar a un jugador. **Nueva temporada.** **Planificar entrenamiento** (y con el material elegido, que se recuerda, solo propone lo que se puede hacer; "Otra propuesta"). **Imagen del resultado** compartida; en una derrota, fondo gris claro u oscuro y destacado del rival por dorsal. **Ayuda**: desde Ajustes, buscar y desplegar; contactar y valorar avisan si aún no hay correo ni ficha. **Textos legales** completos con el aviso de datos pendientes. **Ficha del jugador** con partido a partido y PDF; **comparado con el equipo y puntos débiles** (pocos tiros, sin temporada anterior no hay que elegir, y en el PDF). |
| `screen-security-test.tsx` | 23 | **Copia de seguridad:**<br>• crear y compartir (se ve la fecha) y guía de la copia automática;<br>• **restaurar** (enseña el contenido, pide escribir RESTAURAR si hay datos, sustituye y vuelve al inicio; en un móvil vacío restaura directamente; un archivo que no es una copia se explica y no toca nada);<br>• **aviso en Inicio** a los 15 días ("Hacer copia" / "Ahora no").<br>**Bloqueo:**<br>• activar → crear PIN (repetido, y si no coincide vuelve a empezar);<br>• cambiar y quitar piden el actual;<br>• **pantalla de bloqueo al abrir**, PIN incorrecto con intentos restantes, **5 fallos → esperar**;<br>• **Face ID/huella** (y si falla, el PIN);<br>• **PIN olvidado** con el código del móvil → PIN nuevo; sin código → borrar todo;<br>• **al volver a la app** (Al salir / 5 min), sin bloquear al hacer una foto o compartir;<br>• "Bloquear ahora". |

> La prueba de **dar de baja** encontró un fallo real (se perdía el dorsal del jugador) y quedó corregido antes de llegar al móvil.

---

## 3. Pruebas manuales (solo lo que necesita un móvil de verdad)

Tras actualizar: `npx expo start --clear` y abrir en Expo Go. Hazlo una vez en **iPhone** y otra en **Android**.

1. [ ] **Se ve bien** (diseño definitivo, estilo Apple claro con acento naranja): recorre las pestañas, un partido en directo y un resumen. Nada cortado, apretado ni solapado (en tablet, nada estirado).
2. [ ] **Campo del partido en directo**:
   - toca el campo y comprueba que el punto naranja sale **justo donde tocas** y que la etiqueta 2/3 es correcta, también cerca de la línea de 3 y en la esquina;
   - en **tablet** la pantalla se pone **en horizontal**; en el **móvil**, en vertical con el campo en vertical;
   - las líneas blancas se ven bien sobre el parqué y está claro qué canasta es de cada equipo.
3. [ ] **Reloj real**: arráncalo y comprueba que corre. Desde el menú → "Ajustar reloj", déjalo en pocos segundos y comprueba que al llegar a 0 se para solo y aparece "Fin del cuarto".
4. [ ] **Cerrar la app con el reloj en marcha**: ciérrala del todo, espera un minuto y ábrela desde Partidos. El reloj ha seguido descontando.
5. [ ] **Pantalla encendida**: durante el partido en directo la pantalla no se apaga sola.
6. [ ] **PDF**: desde un resumen, "Informe PDF del partido". Se abre el menú Compartir y el PDF se ve bien, con el escudo si lo tienes.
7. [ ] **Imagen del resultado**: compártela (por ejemplo, contigo mismo por WhatsApp) y comprueba que se ve bien.
8. [ ] **Vídeo**: pega un enlace de YouTube de un partido (puede ser oculto). Se reproduce dentro de la app y, tras sincronizar, tocar una jugada salta a su momento. Prueba también "Vídeo del móvil".
9. [ ] **Foto de jugador** con la cámara y con la galería.
10. [ ] **Copia de seguridad de verdad**: Ajustes → Copia de seguridad → "Crear copia ahora" → guárdala en Drive o en Archivos. Después "Restaurar una copia" → elige ese archivo → escribe RESTAURAR. Comprueba que están los equipos, los partidos y **las fotos**. Si tienes otro móvil, prueba a restaurarla allí (de iPhone a Android también vale).
11. [ ] **Bloqueo**: activa el PIN y cierra la app del todo. Al abrirla pide el PIN. Ve a otra app y vuelve: lo vuelve a pedir. **Hacer la foto de un jugador o compartir un PDF NO debe pedirlo.** Con la huella activada (Android) se desbloquea sola. En iPhone con Expo Go, Face ID no funciona y pedirá el código del iPhone (es normal: Face ID solo funciona en la app instalada de verdad).
12. [ ] **PIN olvidado**: en la pantalla de bloqueo, "¿Has olvidado el PIN?" → "Usar el código del móvil" → pon el código de tu móvil → crea un PIN nuevo.
13. [ ] **Gráficas**: abre el resumen de un partido. Los tres anillos de tiro **se forman con animación** y las barras crecen; los números se leen bien. Genera el **PDF** del partido, de la temporada (Estadísticas) y de un jugador, y comprueba que salen las gráficas en color.
14. [ ] **Entrenamientos con material**: en Entrenamientos, "Material disponible", quita lo que no tengas y elige los balones. Propón un entrenamiento: empieza con un calentamiento de prevención y otro con balón, y nada pide material que no tienes. Prueba "Otra propuesta". Abre un calentamiento y mira la fuente.
15. [ ] **Barra de pestañas y títulos grandes**: en un iPhone con iOS 26 la barra de abajo es de cristal (deja ver el contenido al hacer scroll) con iconos del sistema; en Android, la barra de Material. Arriba de cada pestaña, el título grande; al tocar el escudo de la derecha vuelves a "Elige equipo". El final de las listas no queda tapado por la barra.
16. [ ] **Ayuda, contactar y textos legales**: Ajustes, "Ayuda y preguntas frecuentes": busca "copia" y despliega una respuesta. "Contactar" y "Valorar" avisan de que aún no están listos (falta el correo y publicar). Abre la Política de privacidad y las Condiciones (Ajustes, Privacidad) y comprueba que se leen bien; los enlaces abren el navegador.
17. [ ] **Imagen de una derrota**: en un partido perdido, la imagen sale en gris claro (y oscuro como opción), sin rojo ni el color del equipo, con el jugador destacado.
18. [ ] **Salto inicial y tiempo muerto**: empieza un partido nuevo. Sale "Salto inicial": elige quién lo gana y comprueba que el reloj arranca solo. Pulsa "T. muerto", elige un equipo: el reloj se para y sale "Partido pausado" con el partido detrás (sin poder tocarlo). "Reanudar" lo arranca. Marca una técnica y una antideportiva al mismo jugador: queda "DESC".
19. [ ] **Comparado con y puntos débiles** (ficha del jugador): con varios partidos registrados, las zonas salen en verde o rojo con la diferencia escrita, las frases de puntos débiles tienen sentido para ese jugador, y si tiene temporada anterior se puede cambiar la referencia. En el PDF de la ficha aparecen las dos cosas.

Si algo falla, dime en qué número y qué ves.
