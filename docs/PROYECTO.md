# Basket Stats — Documento de proyecto

> **Documento vivo.** Recoge TODAS las decisiones tomadas sobre la app. Cualquier conversación nueva debe leer este archivo y [BITACORA.md](BITACORA.md) antes de hacer nada.
> Nombre "basket-stats" provisional (el nombre comercial está pendiente de decidir).
> Última actualización: 2026-11-25.

---

## 1. Qué es la app

App para llevar la **estadística avanzada de partidos de baloncesto desde el banquillo**, pensada para **ligas menores (de EBA hacia abajo)**. Categorías seleccionables: **Infantil, Cadete, Junior, Sénior y Otra** (el usuario quitó las de minibasket el 2026-11-24; "Otra" permite escribir cualquier categoría). Además de registrar estadísticas, ofrece análisis post partido y de temporada, fichas de jugador (exportables a PDF) y recomendaciones de ejercicios de entrenamiento.

Prioridades del usuario (propietario del proyecto):
- **Muy completa pero muy fácil de usar.** La pantalla de partido en directo debe ser rapidísima (lo que la hace triunfar o fracasar).
- **Comercial:** se publicará en App Store y Google Play cobrando.
- **iOS y Android, móvil y tablet → responsive obligatorio.**
- **Todo en local:** sin base de datos en la nube, sin servicios de IA, sin APIs ni servicios de terceros de pago. Todo el procesamiento y almacenamiento en el dispositivo.

---

## 2. Alcance

### 2.1 Entra

| Funcionalidad | Notas |
|---|---|
| Equipos y jugadores | Ficha de jugador con **foto, datos físicos y estadísticas** partido a partido y promedios de temporada. |
| Estadística en directo | **Alto nivel de detalle.** Registro de **cambios** (necesario para **+/-** y **quintetos**). **Mapa de tiro.** Debe ser lo más rápido posible. |
| Estadísticas "a la carta" | Plantillas **"Básico"** y **"Completo"** + personalización (activar/desactivar cada estadística a registrar). **Regla:** lo que no se registra no se puede calcular → al desactivar algo, la app avisa de qué se pierde (ej.: sin pérdidas no hay posesiones ni ORtg/DRtg). |
| Estadística del rival | Se elige **al empezar cada partido**: **jugador a jugador**, **solo como equipo**, o solo **marcador**. Con solo marcador: parciales, rachas, puntos encajados por quinteto. Para stats defensivas avanzadas hace falta al menos tiros, pérdidas y rebotes ofensivos del rival (aunque sea como equipo). |
| Partido guardado y repasable | Cada partido (propio + rival) se guarda **jugada a jugada** (play-by-play) y se puede repasar cuando se quiera. |
| Análisis post partido y de temporada | **Motor de reglas** (sin IA) que genera frases tipo: *"Habéis perdido el rebote ofensivo 14-5; en las derrotas os pasa en el 80% de los partidos"*. |
| Ejercicios de entrenamiento | **Biblioteca de ejercicios incluida en la app**, filtrable por **nº de jugadores asistentes**, objetivo y duración, y enlazada con las debilidades detectadas por el análisis. El contenido (ejercicios) es trabajo a validar por el usuario (entrenador). |
| Ficha PDF del jugador | Generada en el móvil y enviada por el **menú Compartir nativo** (WhatsApp, email…). Sin servidor. |
| Copia de seguridad (3 capas) | Ver §5. |
| Bloqueo opcional con PIN / Face ID | Protege fichas con fotos y datos de menores (suma para RGPD). |
| Vídeo enlazado (v2) | Ver §6. |
| **Imagen del resultado para compartir** (al final) | Generar una **imagen del resultado del partido** para subirla a redes sociales o compartirla por cualquier vía (menú Compartir). Idea del usuario 2026-11-24; los detalles se definirán más adelante. |

### 2.2 Descartado (decisión explícita del usuario)

- Alertas durante el partido (recomendaciones de cambios/tiempos muertos).
- Análisis/scouting de equipos rivales.
- Análisis de toda la liga (requeriría scraping de federaciones: internet, frágil y legalmente dudoso).
- Uso / sincronización entre varios dispositivos (de momento no interesa).

### 2.3 Formato de partido

- **4 cuartos de 10 minutos**, prórrogas de **5 minutos**, **sin minutos obligatorios**.
- Nº de periodos y duración serán **configurables** igualmente (cubre torneos/federaciones con otras normas; coste casi nulo).

### 2.4 Fases orientativas

- **v1:** equipos, jugadores con ficha, estadística en directo (con cambios, +/-, quintetos, mapa de tiro, stats a la carta), estadística avanzada, repaso de partido, análisis post partido y de temporada, ficha PDF, copia de seguridad, suscripción.
- **v2:** biblioteca de ejercicios + planificador de entrenamientos según asistencia; vídeo enlazado y sincronizado.
- **Futuro (si va bien):** lo que surja (p. ej. sincronización multi-dispositivo, que ya sí requeriría servidor).

El detalle de las estadísticas concretas a registrar **está pendiente** ("en las estadísticas ya entraremos después").

---

## 3. Cuentas, login y suscripción

- **Sin login ni registro.** La suscripción va asociada a la cuenta Apple / Google del dispositivo.
- Compra y comprobación de la suscripción **en el propio dispositivo** (StoreKit en iOS, Play Billing en Android). Sin servidor propio.
- Botón **"Restaurar compras"** obligatorio (lo exige Apple) — para cambio de móvil.
- **Idea de precio / comunicación (para el final, usuario 2026-11-24):** subir algo el precio de la suscripción y **anunciar que con una misma cuenta se puede tener la app activa en varios dispositivos**, aclarando que **los equipos y datos no se comparten** entre ellos (cada dispositivo tiene los suyos; se pasan con la copia de seguridad). **Matiz a reflejar en el texto:** "misma cuenta" = mismo Apple ID (iPhone/iPad) o misma cuenta de Google (Android); **no** cruza entre iOS y Android.
- **La suscripción va por cuenta, no por dispositivo:** un iPhone y un iPad con el mismo Apple ID comparten la suscripción; igual en Android con la misma cuenta de Google. **No se comparte entre iOS y Android** (sin servidor propio no hay forma de vincularlas). Los **datos** sí son por dispositivo (cada uno tiene su base de datos local; se pasan con la copia de seguridad).
- **Modelo:** **1 mes de prueba gratis** gestionado por la tienda (una sola vez por cuenta Apple/Google; reinstalar no lo reinicia) y después **suscripción mensual** (las temporadas tienen longitudes distintas: playoffs, eliminatorias…). Precio pendiente.
- **Regla única de acceso:** **sin suscripción activa se puede hacer TODO excepto crear partidos nuevos.** Se puede crear equipo, jugadores, ver y exportar datos, analizar partidos antiguos (útil en pretemporada/postemporada sin pagar). Aplica igual si no ha pagado nunca, si cancela o si falla el pago.
- **Paywall:** aparece al pulsar **"Nuevo partido"** por primera vez → *"Empieza tu mes gratis"*. Así el usuario se engancha configurando su equipo antes de poner la tarjeta.

---

## 4. Flujo de primer uso (orden de pantallas)

Decisión del usuario: **las pantallas se diseñan y programan en el orden en que las ve el usuario.**

1. **Pantalla de carga** — balón que **bota y gira** (sombra que se encoge al subir) + "Cargando..." + escudo del equipo (**redondo**; genérico si no hay). ✅ Hecha.
2. **Bienvenida** — 3 diapositivas saltables explicando la app (textos provisionales). ✅ Hecha.
3. **Elegir cómo empezar** — *"Crear mi equipo"* o *"Restaurar una copia de seguridad"* (imprescindible para cambio de móvil). ✅ Hecha.
4. **Crear equipo** + confirmación "¡Equipo creado!" (Añadir jugadores → alta de jugador / Más tarde). ✅ Hecha. Permisos de cámara y galería.
5. **Elegir equipo** ✅ — lista de equipos (tarjeta con escudo, nombre, categoría · temporada, "Último usado"), tocar = abrir; ✏️ = editar; botón fijo **"＋ Añadir equipo"**. En tablet, 2 columnas.
6. **Editar equipo** ✅ — mismo formulario (sin temporada) + "Zona peligrosa" → **Borrar equipo** con **confirmación segura: escribir el nombre del equipo** (no distingue mayúsculas ni tildes). Borra también todo lo que cuelga del equipo y su escudo.
7. **Pestañas del equipo** ✅ (barra inferior): **Inicio · Plantilla · Partidos · Estadísticas · Ajustes**. Cabecera común con escudo, nombre, categoría · temporada y botón **"Cambiar"** (vuelve a elegir equipo).
   - **Inicio:** "Nuevo partido", aviso si no hay jugadores, **Próximo partido** (pendiente), **Último partido**, accesos rápidos.
   - **Ajustes:** Equipo (editar, **Temporadas**, cambiar equipos) · Datos (Copia de seguridad) · App (Bloqueo, Suscripción, Privacidad) · Ayuda (**ayuda y preguntas frecuentes**, **contactar** por correo, **valorar la app**, ver otra vez la bienvenida) · versión.

**Bloque de pantallas MVP (hecho el 2026-11-25, sesión 2).** Todas existen con sus botones y opciones; lo que aún no funciona muestra un aviso "Próximamente" (función `comingSoon()` de `src/lib/soon.ts`, buscarla para ver lo pendiente):

| # | Pantalla | Ruta | Funciona de verdad | Pendiente (botones con "Próximamente") |
|---|---|---|---|---|
| 1 | Plantilla (pestaña) | `(tabs)/plantilla` | Lista por dorsal, alta, ficha, "Otros jugadores del equipo" + Recuperar, acceso a Temporadas | Exportar plantilla PDF |
| 2 | Alta / edición de jugador | `jugador/nuevo`, `jugador/editar/[id]` | Todo: foto, datos, validaciones, dorsal único por temporada, "Guardar y añadir otro", dar de baja, borrar | — |
| 3 | Ficha de jugador | `jugador/[id]` | Datos, edad, historial por temporadas, alta en la temporada | Estadísticas (salen "—"), mapa de tiro, partido a partido, PDF, compartir |
| 4 | Lista de partidos (pestaña) | `(tabs)/partidos` | Lista, filtros, balance V-D, selector de temporada, abrir pendiente | Resumen de partido jugado |
| 5 | Nuevo partido / preparación | `partido/preparar` (`?id=` edita) | 4 pasos (Datos, Convocatoria, Quinteto, Opciones), guardar pendiente, editar, borrar | Partido en directo (al pulsar "Empezar" va a "Próximamente"), estadísticas a la carta, vídeo (v2) |
| 6 | Temporadas + Nueva temporada | `equipo/temporadas`, `equipo/temporada-nueva` | Ver/cambiar temporada, crear copiando plantilla (quién sigue), borrar | — |
| 7 | Copia de seguridad | `copia-seguridad` | ✅ **Crear copia** (archivo `.basketstats` → Compartir), fecha de la última copia, recordatorio (aviso en Inicio), guía de la copia automática de iCloud/Google | Capturas de la guía |
| 8 | Restaurar copia | `restaurar` | ✅ Elegir el archivo, ver qué contiene, confirmar escribiendo RESTAURAR si ya hay datos, sustituir y volver al inicio | — |
| 9 | Bloqueo + PIN | `bloqueo`, `pin` (`?modo=crear`, `cambiar` o `desactivar`) | ✅ PIN cifrado, Face ID/huella, tiempo para volver a pedirlo, bloquear ahora, pantalla de bloqueo (`components/lock/LockScreen.tsx`), PIN olvidado | — |
| 10 | Privacidad | `privacidad` | Abrir ajustes del móvil, **Borrar todos los datos** (escribiendo BORRAR), ✅ **Política de privacidad y Condiciones de uso** (`legal/[doc]`, §7) | — |
| 11 | Suscripción / paywall | `suscripcion` (`?paywall=1`) | Paywall al primer "Nuevo partido" con **suscripción SIMULADA** (`src/lib/subscription.ts`) | Pagos reales, precio, restaurar compras, gestionar |
| 12 | Estadísticas (pestaña) | `(tabs)/estadisticas` | Vistas Equipo / Jugadores / Quintetos / Análisis, selector de temporada, tabla de jugadores → ficha | Todos los cálculos (salen "—"), informe PDF, gráficas, comparar temporadas, ejercicios (v2) |

**Arranque de la app (decidido):** la bienvenida y "¿Cómo quieres empezar?" **solo aparecen mientras no hay ningún equipo**. Con equipos: carga (con el escudo del último usado) → **Elegir equipo** (siempre, decisión del usuario 2026-11-24) → pestañas de ese equipo. Si se borran todos los equipos, se vuelve a "¿Cómo quieres empezar?".

**Navegación (pila):** `[Elegir equipo] → [Pestañas]`; "atrás"/"Cambiar" desde las pestañas vuelve a Elegir equipo. Tras crear un equipo, "Más tarde" (o el "atrás" físico de Android) deja la pila así: `[Elegir equipo] → [Inicio del equipo nuevo]`.

**Estado (2026-11-25, sesión 4):** hechas todas las funcionalidades complejas salvo la **suscripción real (12)** y la **preparación de la publicación (13)**. Lo siguiente (pedido por el usuario): **ajuste visual de la app y detalles finos**. Ver §14.

### 4.1 Equipos y temporadas (decidido 2026-11-24)

- **Un usuario puede llevar varios equipos** con una sola suscripción (p. ej. infantil y junior del mismo club).
- Cada equipo persiste entre años y tiene **temporadas** dentro (2026/27, 2027/28…). Al empezar una temporada nueva se ofrece **copiar la plantilla** de la anterior (marcar quién sigue). Las estadísticas van por temporada; el historial del jugador se acumula.
- **Datos del equipo:** obligatorios solo **nombre** y **categoría** (**Infantil, Cadete, Junior, Sénior, Otra** → con "Otra" se escribe el nombre) y la temporada (autorrellenada). Opcionales: **escudo** (cámara o galería, recortado, **siempre redondo**), género (masculino/femenino/mixto), temporada (autorrellenada, p. ej. 2026/27), competición/liga (texto libre), club, entrenador y ayudantes (salen en los PDF), **color principal**.
- **Color principal**: paleta de 12 colores de equipación (no selector libre). Sin escudo propio, se dibuja uno genérico con las **iniciales** del equipo sobre su color.
- **Color principal + escudo personalizan la app** (botones, cabeceras, pantalla de carga, PDF). Hoy ya se usan en la pantalla de carga y en el escudo; el resto, en el rediseño.
- **Imágenes** (escudo y fotos): recorte cuadrado (iOS siempre cuadrado; Android forzado 1:1), reducidas a **512 px** y JPEG 70 %, guardadas en la carpeta de documentos de la app (`images/logos`, `images/players`).
- **Permisos:** la **galería no necesita permiso** en iOS ni Android (selector del sistema); la **cámara sí** (se pide la primera vez; si se deniega se muestra aviso con botón "Abrir ajustes"). Micrófono bloqueado. Textos de permiso en español en `app.json`.
- Tras guardar el equipo: *"¿Añadir jugadores ahora?"* (alta rápida). La ficha completa del jugador es una pantalla aparte que se diseña después.

### 4.1.1 Jugadores (decidido 2026-11-25)

- El **jugador pertenece al equipo** y se conserva entre temporadas; la **plantilla es por temporada** (tabla `season_players`) con el **dorsal de esa temporada** (texto: admite `0` y `00`).
- Obligatorios: **nombre y dorsal**. Opcionales: apellidos, **apodo** (nombre corto del partido; si no hay, "Juan G."), foto, posición (Base, Escolta, Alero, Ala-pívot, Pívot), fecha de nacimiento (dd/mm/aaaa, se muestra la edad), altura (cm, 100–250), peso (kg, 25–200), mano dominante, notas.
- **Dorsal único** dentro de la misma temporada.
- **Dar de baja** = sale de la plantilla de esa temporada pero se conserva todo; aparece en "Otros jugadores del equipo" con botón **Recuperar**. **Borrar** = elimina ficha y estadísticas de todas las temporadas (confirmación escribiendo el nombre).
- **Nueva temporada:** propone la siguiente; lista de jugadores de la última temporada todos marcados ("¿Quién sigue?"), conservando el dorsal.
- Al abrir un equipo se ve siempre su **temporada más reciente**; se puede cambiar desde Temporadas (o con los chips de Partidos/Estadísticas).

### 4.1.2 Preparación del partido (decidido 2026-11-25, provisional hasta probarlo)

- 4 pasos con indicador arriba (se puede saltar entre ellos): **Datos** (rival*, fecha* precargada hoy, hora, local/visitante, tipo: Liga/Copa/Playoff/Torneo/Amistoso, pabellón) → **Convocatoria** (con ≤12 jugadores vienen todos marcados; >12 se permite con aviso; mínimo 5) → **Quinteto inicial** (exactamente 5 convocados) → **Opciones** (registro del rival: jugador a jugador / solo equipo [por defecto] / solo marcador; estadísticas: Básico / Completo [por defecto] / A la carta; formato 4×10 + prórroga 5 editable; vídeo v2).
- **"Guardar para más tarde"** (solo exige el paso 1) deja el partido **pendiente**; **"Empezar partido"** exige todo.
- Paywall: la primera vez que se pulsa "Nuevo partido" sin suscripción → pantalla de suscripción. Mientras no haya pagos reales, "Empieza tu mes gratis" activa una **prueba simulada** (se puede reiniciar desde Ajustes → Suscripción).

### 4.1.3 Estadísticas, directo y análisis (decidido por Claude el 2026-11-25, por delegación del usuario; a validar probándolo)

- **Estadísticas registrables** (`src/lib/stats/catalog.ts`): tiros y mapa de tiro (**siempre activos**: los tiros son el marcador y se apuntan tocando el campo; desde 2026-11-25), cambios, rebote ofensivo, rebote defensivo, asistencias, pérdidas, recuperaciones, tapones, faltas cometidas, faltas recibidas y tiempos muertos.
  - **Básico** = tiros, mapa de tiro, cambios, rebotes, asistencias, faltas y tiempos muertos.
  - **Completo** = todo.
  - **A la carta** = elegir; recuerda la última selección.
  - Se avisa de lo que se pierde (p. ej. "Posesiones (falta: Pérdidas)").
- **Directo** (`partido/directo/[id]`), **rediseñado el 2026-11-25 a petición del usuario**:
  - **Campo completo siempre a la vista** (`components/live/FullCourt.tsx` + `lib/stats/fullCourt.ts`):
    - suelo de parqué y líneas FIBA blancas con una sombra suave para el contraste;
    - la zona de cada canasta va pintada: la nuestra con el color del equipo y la del rival en gris;
    - encima del campo, el nombre de cada equipo con una flecha hacia la canasta que ataca;
    - el ancho se dibuja un **10 % más ancho** para acertar en el triple de esquina (el 2/3 se calcula con las medidas reales).
  - **Tiro de campo:**
    1. **tocar el campo** donde fue. La app sabe de **qué equipo** es (por la mitad) y si vale **2 o 3**, y pone la etiqueta junto al punto. Tocar otro sitio **mueve** el punto. "✕ Quitar punto" (botón de 44 pt en el panel, no en el campo) lo quita;
    2. **quién lo tiró**: un jugador nuestro o, con el rival jugador a jugador, su dorsal (los usados, a un toque; "Otro…"; "Sin dorsal");
    3. **Anotado / Fallado**;
    4. si entra, **asistencia** (o "Sin asistencia"); si falla, **rebote**: nuestro jugador, "Rival" o "Fuera". **Al elegir, el panel se cierra solo** (por si hay contraataque).
  - **Tiros libres y demás acciones:** jugador (o RIVAL) → acción (TL ✓/✗, rebotes, asistencia, pérdida, robo, tapón, faltas).
  - **Lados:**
    - atacamos la canasta B (derecha / arriba) al empezar, salvo que se toque **⇄** (encima del campo, o en el menú "Cambiar de lado");
    - **en el descanso se cambia de canasta solo**, como en la pista (las prórrogas siguen como la 2ª parte);
    - el lado elegido se guarda por partido (ajuste `live_side:<id>`).
  - Los tiros se **guardan como siempre** (media cancha respecto a la canasta atacada): sirven los mapas de tiro, las zonas y los tiros ya guardados.
  - **Disposición:**
    - **tablet en horizontal**: marcador arriba, campo a la izquierda y, a la derecha, jugadores, RIVAL y panel;
    - **móvil en vertical**, con el **campo también en vertical** (nuestra canasta arriba) y la columna de jugadores a su derecha. Es casi la misma escala que tumbando el móvil y no hay que girarlo.
    - La pantalla se adapta a la forma real: en iOS 27 el sistema puede no respetar el giro, y entonces la pantalla se ajusta sola. Se pide con `orientation` en `Stack.Screen`, sin librerías nuevas.
  - Rival:
    - "jugador a jugador" pide el dorsal (los ya usados salen a un toque);
    - "solo equipo" registra todo del rival sin dorsal;
    - "solo marcador": en su mitad solo hay "Anotado", más un botón "+1 TL".
  - **Salto inicial** (2026-11-25, pedido por el usuario "para no estar tan pendiente del tiempo"):
    - al empezar el partido, una ventana encima del campo pregunta **quién gana el salto**;
    - al marcarlo se guarda la jugada (`jump_ball`, team = quien lo gana) y **arranca el reloj**; también "Empezar sin indicarlo";
    - solo al principio (primer periodo, reloj sin tocar y sin jugadas). Los demás periodos empiezan con el reloj como siempre (en FIBA se sacan por posesión alterna).
    - El salto es el punto de sincronización del vídeo por defecto. No se quita con "Deshacer"; se puede borrar en "Jugada a jugada".
  - **Tiempo muerto = pausa** (2026-11-25):
    - con el botón **"T. muerto"** de la barra de abajo (o el menú) se elige el equipo;
    - **el reloj se para** y aparece **"Partido pausado"** con **"Reanudar"**, sobre un fondo translúcido: el partido se ve detrás pero no se puede tocar;
    - "Reanudar" vuelve a arrancar el reloj. "Ha sido un error: quitar el tiempo muerto" lo borra y deja el reloj como estaba;
    - si se cierra la app durante el tiempo muerto, al volver sigue en pausa.
  - Para tiros libres y demás, se mantiene **tocar el reloj para pararlo o reanudarlo**.
  - **Faltas técnica y antideportiva** (2026-11-25), con las reglas FIBA:
    - botones "Técnica" y "Antidep." junto a "Falta". Se guardan como falta con su tipo (`extra.foul`);
    - cuentan como falta del jugador (5 = eliminado) y de equipo (bonus);
    - **descalificado (DESC)** con 2 técnicas, 2 antideportivas o una de cada;
    - **técnica al banquillo** (entrenador) en el menú, para cada equipo: no es de ningún jugador ni cuenta como falta de equipo.
  - Reloj:
    - arranca y para tocándolo; con pulsación larga o desde el menú se ajusta;
    - al llegar a 0 se para solo y cierra el periodo;
    - se guarda la hora real de arranque, así que si se cierra la app sigue descontando.
  - Faltas de equipo por periodo (las prórrogas cuentan como el último cuarto), **bonus desde la 4ª**. Eliminado con **5 faltas personales**.
  - "Deshacer" borra la última jugada.
  - Cada jugada guarda el periodo, el reloj y la **hora real** (para el vídeo).
- **Cálculos** (`src/lib/stats/engine.ts`):
  - valoración FEB (sin tapones recibidos);
  - posesiones = TCI − RO + PER + 0,44·TLI;
  - ORtg/DRtg por 100 posesiones;
  - eFG%, TS%, % de rebote ofensivo y AST/PER.
  - Lo no registrado sale "—".
- **Análisis** (`src/lib/stats/analysis.ts`): motor de reglas con los umbrales en `RULES`, para ajustarlos con la experiencia del entrenador.
- **Ejercicios** (`src/lib/training/drills.ts` + `warmups.ts`): **50 ejercicios** (27 de la biblioteca inicial y 23 calentamientos basados en fuentes reconocidas, §4.1.4), **pendientes de validar por el entrenador**. El planificador propone calentamiento (un bloque de prevención y otro con balón), parte principal (según objetivos, asistencia y material) y parte final.
- **Vídeo**:
  - YouTube se puede sincronizar y saltar a cada jugada. Google Drive solo se puede ver: su reproductor no permite saltar.
  - Del móvil (galería) se elige el vídeo y se guarda solo la referencia. En iOS es una copia temporal: si se borra, se vuelve a elegir.
- **Imagen del resultado** (2026-11-25):
  - victoria o empate: en el color del equipo o en oscuro;
  - **derrota: siempre en grises neutros** (claro u oscuro), sin el color del equipo ni rojo (el escudo, si tiene foto, se mantiene);
  - "¡VICTORIA!" se deja con exclamación (decisión del usuario).
- **Jugador destacado por valoración** (valoración FEB, a igualdad más puntos) de cada equipo; del rival solo si se registra jugador a jugador (por dorsal). Sale en la imagen (se puede ocultar), en el resumen del partido y en su PDF.

### 4.1.4 Calentamientos y material (pedido por el usuario el 2026-11-25)

El usuario pidió **más calentamientos y más "reales"**, sacados de **fuentes muy reputadas**, y una sección de **material** para planificar según lo que haya (conos, fitball, picas…).

**Fuentes consultadas** (se cita la que corresponde en el detalle de cada ejercicio, "Fuente"):
- **SHRED Basketball** (Universidad de Calgary): calentamiento neuromuscular de 10 min con partes aeróbica, de agilidad, de fuerza y de equilibrio, cada ejercicio con nivel 1 y 2. Sus equipos tuvieron un **36 % menos de lesiones de rodilla y tobillo**. Web: ucalgary.ca/shred-injuries/all-sports/basketball (y su hoja "NMT Basketball Handout").
- **Basket-Up** (Valencia Basket y Universitat de València; *Applied Sciences* 2024, doi 10.3390/app14145969): 20 min en tres partes (movilidad; fuerza, cambios de dirección y saltos; agilidad y reacción), con tres niveles. En jugadores de 13 a 17 años mejoró la agilidad más que el FIFA 11+.
- **FIFA 11+** (F-MARC): el programa de prevención más estudiado (planchas, nórdico, equilibrio a una pierna, saltos).
- **FBCV** (Federación de Baloncesto de la Comunitat Valenciana, artículo de prevención de lesiones en jugadores jóvenes):
  - calentamiento de infantil y cadete en este orden: continuo ligero con balón (6-7 min), prevención tipo FIFA 11+ (5-6 min), específicos (2c2, 1c1, trenzas, tiros libres) y sprints de activación (3 × 15 m);
  - el 45 % de las lesiones ocurre en los aterrizajes;
  - material: **fitball, discos de equilibrio / BOSU**, bote a una pierna, arrancadas y frenadas.
- **Jr. NBA** (planes de entrenamiento oficiales): apoyos y saltos con balón a la voz del entrenador, calentamiento dinámico botando, juegos de bote.
- Revisión de Berdejo-del-Fresno (2011): antes de jugar, **estiramientos dinámicos, no estáticos** (los estáticos bajan el salto y la velocidad).

**Cómo queda:**
- Cada calentamiento es de un **bloque**:
  - **prevención**: activación, fuerza, equilibrio y aterrizajes (12 ejercicios);
  - **con balón**: el calentamiento específico (14 contando los 3 que ya había).
  - El planificador pone **uno de cada** (y otro con balón si el entrenamiento dura 105 min o más), siguiendo la estructura de la FBCV.
- **Material** (`src/lib/training/equipment.ts`):
  - conos, picas, vallas bajas, aros, escalera de coordinación, fitball, disco de equilibrio o BOSU, gomas elásticas, balón medicinal y pelotas de tenis;
  - y los **balones**: uno por jugador, uno cada dos o pocos. Se dan por hechos la pista, las canastas y unos pocos balones.
  - Cada ejercicio dice qué material le hace falta; "picas o vallas" vale con cualquiera de los dos.
- **"Material disponible"** se elige en la biblioteca y en el planificador (se pliega y muestra un resumen). **Se recuerda por equipo** (ajuste `training_kit:<id>`, viaja en la copia). Si nunca se ha elegido, se supone que hay de todo y el entrenador quita lo que no tiene.
- La biblioteca filtra también por **fase**. El planificador tiene **"Otra propuesta"**: da otra combinación con los mismos datos.
- La tarjeta del ejercicio muestra el material que necesita, y el detalle muestra los balones, el material y la **fuente**.

### 4.2 Enfoque MVP (decidido 2026-11-24)

**Todo el aspecto visual actual es PROVISIONAL.** Primero se construye un **producto mínimo viable** con todas las pantallas y funcionalidades; cuando esté completo se rediseñarán estilos, colores, animaciones y disposiciones. Por eso: priorizar funcionalidad y estructura sobre pulido visual, y centralizar colores/medidas en `src/theme.ts` para poder cambiarlos fácilmente.

Después (orden propuesto, a confirmar a medida que avancemos): preparación del partido (convocatoria, quinteto inicial, modo de registro del rival, vídeo) → **partido en directo** → repaso y análisis post partido → ficha de jugador y PDF → equipo y temporada → entrenamientos y ejercicios → ajustes, copia de seguridad y suscripción.

### 4.3 Diseño visual (DEFINITIVO, elegido por el usuario el 2026-11-25)

Tras probar cuatro estéticas con un botón de desarrollo, el usuario eligió esta combinación y pidió **quitar el resto** (se borraron las demás paletas, el botón 🎨 y `src/design/`). Todo está en **`src/theme.ts`**:
- **Colores Apple, apariencia clara** (HIG → Color):
  - fondo agrupado `#F2F2F7` y bloques blancos sin borde;
  - separadores `#C6C6C8`, relleno `rgba(118,118,128,0.12)`;
  - texto `#000` y secundario `#6E6E73` (4,5:1);
  - rojo `#E5302F` y verde `#248A3D`.
  - `app.json` con `userInterfaceStyle: "light"`: no hay modo oscuro. Se mantiene `expo-system-ui`, para que en Android se respete el modo claro.
- **Acento naranja baloncesto `#D9661F`**, con texto blanco encima (≥3:1 en negrita).
- **Letra y formas Apple** (HIG → Typography, Layout, Buttons, Lists, Toggles, Tab bars):
  - escala oficial 34 / 28 / 22 / 20 / 17 / 16 / 15 / 13 / 12 / 11, nunca por debajo de 11, máximo Bold. La aplica sola `createStyles()` en todas las pantallas (cada tamaño hasta 30 se ajusta al más cercano; las cifras grandes del marcador no se tocan). Las tarjetas pierden el borde;
  - márgenes de 20 y radios de 10 y 16; todo lo pulsable mide al menos 44 pt;
  - listas como la app Ajustes: icono blanco en un cuadrado de color, separador que empieza tras el icono, cabecera Footnote;
  - botones cápsula (el secundario, gris con texto naranja);
  - interruptores verdes de serie;
  - pestañas monocromas con el icono relleno en la elegida;
  - cabecera con la flecha de atrás sin texto.
- **Barra de pestañas nativa** (`expo-router/native-tabs`, desde el 2026-11-25): en **iOS 26 es la de cristal líquido** ("Liquid Glass") con símbolos SF (casa, personas, balón, gráfica, engranaje; rellenos en la elegida); en Android, la barra de Material con sus iconos (necesita `expo-symbols`). Color activo: el naranja.
- **Títulos grandes** (HIG → Large Title, 34 pt en negrita) en las cinco pestañas: el título de la pestaña (en Inicio, el nombre del equipo) y debajo el equipo y la temporada; a la derecha el escudo, que al tocarlo lleva a elegir otro equipo (`TeamHeader`). Las pantallas de la pila mantienen el título normal de la cabecera, como hace Apple en las pantallas de detalle.
- **Pantalla de carga corta (0,9 s, un bote del balón)** y **paso lateral a «Elige equipo»**, "como pasar una foto": 420 ms; fundido si el móvil tiene "Reducir movimiento".

#### 4.3.1 Gráficas (pedidas por el usuario el 2026-11-25)

"Para los PDF y los partidos, además de las estadísticas, algún gráfico básico pero visual; si son circulares, que se forme el círculo con una animación."

- **En el resumen del partido** (pestaña Resumen, `components/charts/Charts.tsx`):
  1. **Porcentajes de tiro**: tres **anillos** (tiros de 2, triples y tiros libres) que **se van formando** al abrir la pestaña (0,9 s, uno tras otro). Debajo, aciertos/intentos y el % del rival si se registró.
  2. **De dónde salen los puntos**: barra partida en de 2, de 3 y tiros libres, que crece al aparecer, con el % escrito y una leyenda con los puntos.
  3. **Comparativa con el rival**: puntos, canastas, triples y, si se registraron, rebotes, rebotes ofensivos, asistencias, pérdidas, recuperaciones, tapones y faltas. Nuestra barra crece hacia la izquierda y la del rival hacia la derecha; los números van siempre escritos. No sale si del rival solo hay marcador.
  4. **Anotadores**: barras de puntos por jugador, de más a menos.
  5. Siguen las casillas "El partido" y la línea de evolución del marcador.
- **En los PDF** (`lib/pdf/charts.ts`, los mismos dibujos fijos en SVG):
  - **partido**: anillos, reparto, comparativa, anotadores y evolución del marcador;
  - **ficha del jugador**: anillos y reparto de la temporada, y puntos por partido;
  - **temporada**: anillos, reparto, **diferencia de puntos por partido** (verde a favor, rojo en contra) y anotadores;
  - plantilla: sin gráficas (no tiene estadísticas).
  - Se fuerza la impresión en color (`print-color-adjust: exact`).
- **Colores**: nuestro equipo en el naranja de la app y el rival en azul `#257DE0`; en el reparto, tiros libres en verde azulado `#00A383`.
  - Se comprobaron con el **validador de paletas para daltonismo**: pasan todas las pruebas. El gris que se usaba para el rival en el campo se lee como gris y no sirve para distinguir series.
  - El fondo del anillo es el mismo naranja muy claro.
  - Verde y rojo solo para "a favor / en contra".
- Con **"Reducir movimiento"** activado, las gráficas aparecen ya completas, sin animación.
- Los datos se calculan en `lib/stats/charts.ts` (puro, con pruebas).

#### Estilo de los textos (para que no parezca hecho por IA, 2026-11-25)
- **Sin emojis** en la interfaz. Donde un símbolo ayuda, un **icono de línea** (Ionicons) en el botón (`icon` en `PrimaryButton` / `SmallButton`): añadir, cámara, galería, borrar, compartir, PDF, carpeta, nube. Las diapositivas de bienvenida, "¿Cómo quieres empezar?" y la suscripción usan iconos, no emojis.
- **Sin flechas en los textos** ("Ajustes → Temporadas" pasa a "en Ajustes, Temporadas") y **sin exclamaciones** ("Equipo creado").
- **Listas con comas**, no con "·". El "·" se reserva para separar datos en una línea (fecha · hora, categoría · temporada).
- **Sin avisos de "en construcción"** a la vista: fuera las notas de capturas pendientes y de ejercicios por revisar. Se borran `proximamente.tsx` y `ComingSoon.tsx`, que ya no se usaban.
- Directo: "TL" con un icono de acierto o fallo (antes "TL ✓ / ✗"), "Rival" en vez de "RIVAL", y el menú sin emojis.
- Leyenda del mapa de tiro dibujada (punto verde "Anotado", aspa roja "Fallado").
- Las notas de desarrollo ("versión (en desarrollo)") fuera de la interfaz.

---

## 5. Copia de seguridad (3 capas)

1. **Automática del sistema:** iOS incluye los datos de la app en la copia de iCloud; Android en la Auto Backup de Google (**límite ~25 MB** → **comprimir las fotos** de jugadores).
2. **Manual a archivo:** botón **"Crear copia"** → genera **un único archivo** con todo (datos + fotos) → menú **Compartir** → el usuario lo guarda en Google Drive, iCloud Drive, email, WhatsApp a sí mismo… Botón **"Restaurar copia"** para importarlo.
3. **Recordatorio:** *"Hace 15 días que no haces copia"*.

**Requisito:** todo explicado **paso a paso dentro de la app, con capturas**, para un usuario con conocimientos informáticos básicos. *(Capturas pendientes: se harán con el ajuste visual.)*

**Cómo está hecha (2026-11-25, sesión 4):**
- **Archivo:** un único archivo JSON `BasketStats-copia-AAAA-MM-DD.basketstats`. Lleva las filas de todas las tablas (equipos, temporadas, jugadores, plantillas, partidos, convocatorias, jugadas, entrenamientos y ajustes) y las fotos y escudos en base64 con su ruta relativa. También lleva la versión de la BD y un resumen (`src/lib/backup/format.ts`).
- **No viaja en la copia** lo que es del móvil: el PIN (`lock_id`), la fecha de la última copia, el "Ahora no" del aviso y la prueba simulada de la suscripción.
- **Crear:** "Crear copia ahora" → archivo en la caché → menú Compartir (Drive, Archivos/iCloud Drive, correo, WhatsApp…) → se apunta la fecha. No se puede saber si el usuario guardó el archivo o canceló; se apunta igual.
- **Restaurar:** selector de archivos → comprobar el archivo → enseñar su contenido (fecha, equipos, jugadores, partidos, entrenamientos, fotos) → si ya hay datos, escribir **RESTAURAR** → **se sustituye todo**. La app vuelve a la carga y a "Elegir equipo".
  - El orden es seguro: primero se escriben las fotos; después se cambian los datos en una sola transacción (si falla, quedan los de antes); por último se borran las fotos que ya no usa nadie.
  - Una copia de una versión **anterior** de la app se restaura (lo nuevo toma su valor por defecto). Una copia de una versión **más nueva** se rechaza con el aviso "actualiza la app".
  - Al restaurar se conserva el PIN de este móvil.
- **Recordatorio:** aviso en Inicio a los **15 días** sin copia. Si nunca se ha hecho, se cuenta desde que se creó el primer equipo. "Ahora no" lo pospone **3 días**, se apaga en Ajustes → Copia de seguridad y se reinicia al hacer una copia. Es un aviso dentro de la app, no una notificación del móvil (eso necesitaría permisos de notificaciones).
- **Copia automática del sistema:** la BD (`Documents/SQLite` en iOS, `files/SQLite` en Android) y las fotos (`Documents/images`) entran en la copia de iCloud y en la de Google (Expo deja `allowBackup` activado por defecto). El PIN no entra: en Android el llavero se excluye a propósito. La pantalla explica cómo comprobar que la copia automática está activada.

### 5.1 Bloqueo con PIN (decidido por Claude el 2026-11-25 por delegación; a validar probándolo)

- **PIN de 4 cifras.** Se guarda su huella (SHA-256 con sal), nunca el PIN, en el **llavero cifrado del móvil** (`expo-secure-store`). En la BD solo hay un identificador `lock_id` que tiene que coincidir con el del llavero, para que un PIN de una instalación anterior no bloquee una app recién instalada (en iPhone el llavero sobrevive a desinstalar).
- **Cuándo se pide:**
  - al abrir la app;
  - al volver del segundo plano tras el tiempo elegido: **Al salir** (por defecto), 1, 5 o 15 min.
  - **No** se pide al volver de la cámara, la galería, Compartir, el selector de archivos o Face ID (`withLockPaused`, `src/lib/lock/pause.ts`).
- **Pantalla de bloqueo** en un Modal por encima de todo, con el escudo del equipo. **Face ID / huella** opcional: salta sola al aparecer.
- **Fallos:** tras **5 PIN incorrectos** hay que esperar 30 s, luego 1 min, 5 min y 15 min. Los fallos se recuerdan aunque se cierre la app.
- **PIN olvidado:**
  - se entra con el **código de desbloqueo del propio móvil** (o cara/huella) y se crea un PIN nuevo ahí mismo;
  - si el móvil no tiene código, la única salida es **borrar todos los datos** (escribiendo BORRAR) y, si se tiene, restaurar una copia.
- **Cambiar** y **quitar** el PIN piden el PIN actual. "Borrar todos los datos" también quita el PIN.
- **Expo Go en iPhone no permite Face ID**: allí pide el código del iPhone. Face ID se probará con la development build.

---

## 6. Vídeo (v2)

- **No se guarda el vídeo dentro de la app**: se **enlaza** (Google Drive o YouTube; también se valorará archivo de la galería). **Reproducirlo dentro de la propia app** si es posible.
- Durante el partido **cada evento se guarda con la hora real (reloj del dispositivo)**, además del tiempo de juego. → **Diseñar la toma de datos desde v1 guardando este timestamp.**
- El usuario **sincroniza un único punto** (p. ej. el salto inicial) y la app calcula el resto → tocar un evento ("triple de Juan, 3er cuarto") salta a ese momento del vídeo.

---

## 7. RGPD, privacidad y textos legales (redactados el 2026-11-25)

**Hecho** (`src/lib/legal/`, pantalla `legal/[doc]`, enlazados desde Privacidad, Suscripción, Ayuda y "¿Cómo quieres empezar?"):
- **Política de privacidad**, por capas como pide la LOPDGDD (art. 11): primero una tabla de "Información básica" (responsable, finalidad, legitimación, destinatarios, derechos) y después el detalle del art. 13 del RGPD. Explica:
  - que todo se guarda en el dispositivo y que el titular no tiene acceso;
  - que **del dato de los jugadores responde el entrenador o su club** (RGPD art. 4.7), no el desarrollador, que tampoco es encargado (no trata datos por cuenta de nadie). La excepción doméstica (art. 2.2 c y considerando 18) normalmente no cubre llevar un equipo de un club;
  - recomendaciones con **menores**: consentimiento de padres o tutores por debajo de 14 años (LOPDGDD art. 7; LO 1/1982 art. 3), no publicar sin permiso (la AEPD ha multado a clubes por publicar fotos de menores), minimizar, bloqueo;
  - permisos (cámara, selector de fotos, biometría que hace el sistema), PIN cifrado, copias (la manual va sin cifrar);
  - **cuándo salen datos**: Compartir, **YouTube** (la política de YouTube API Services obliga a decir que se usa, a enlazar sus Condiciones y la Política de privacidad de Google, y a avisar de las cookies), Google Drive, correo, valorar, compras (Apple/Google);
  - qué datos trata el titular (correos y datos de pedidos), bases legales, plazos, derechos y reclamación ante la AEPD (calle Jorge Juan 6, 28001 Madrid).
- **Condiciones de uso** (EULA propio): titular (LSSI art. 10), licencia, **suscripción** (prueba de un mes, renovación automática, cancelar 24 h antes, qué se puede hacer sin pagar; lo que piden Apple 3.1.2 y la política de Suscripciones de Google), desistimiento (14 días, TRLGDCU arts. 102 y ss.; lo gestionan Apple y Google), datos y responsabilidad del usuario, ejercicios orientativos (no son consejo médico), servicios de terceros (**"aceptas quedar vinculado por las Condiciones de servicio de YouTube"**, frase que exige YouTube), propiedad intelectual, garantía legal (arts. 114 y ss.), responsabilidad sin limitar derechos del consumidor (art. 86), **términos mínimos que exige Apple** para un EULA propio (Apple no es parte, sin mantenimiento, reembolso por Apple, reclamaciones, embargo, Apple como tercero beneficiario), Google Play, y tribunales del domicilio del consumidor (art. 90.2).
  - La plataforma europea ODR ya no se enlaza: se suprimió el 20/07/2025 (Reglamento UE 2024/3228).
- En "¿Cómo quieres empezar?" (primer uso): "Al continuar aceptas las Condiciones de uso y la Política de privacidad" (YouTube exige que el usuario acepte la política antes de usar la app). En el vídeo de YouTube o Drive, aviso con enlaces a sus condiciones y a la privacidad de Google.
- `legalToMarkdown()` saca los textos en Markdown para publicarlos en una web.

**Fuentes consultadas:** RGPD (EUR-Lex), LOPDGDD, LSSI, TRLGDCU, LO 1/1982 y LO 1/1996 (BOE); App Review Guidelines (3.1.2, 5.1.1), App Privacy Details y "Instructions for Minimum Terms of Developer's EULA" de Apple; políticas de Google Play (Datos de usuario, Seguridad de los datos, Suscripciones); YouTube API Services Developer Policies y Required Minimum Functionality; resoluciones y criterios de la AEPD sobre clubes e imágenes de menores; Reglamento UE 2024/3228 (fin de la ODR).

**Pendiente antes de publicar:**
1. **Datos del titular** en `src/lib/legal/owner.ts`: nombre o razón social, NIF, domicilio y correo de contacto. Mientras falten, los textos dicen "[… pendiente]", sale un aviso arriba y "Contactar" avisa de que no hay correo. Deben coincidir con el vendedor que figure en las tiendas. Para no publicar la dirección de casa, sirve un domicilio que admita notificaciones (oficina virtual o apartado; ver §8).
2. **Publicar los dos textos en una URL pública** (las tiendas no aceptan PDF): por ejemplo una página sencilla, generada con `legalToMarkdown`. Poner esas URL en App Store Connect y Play Console.
3. **Etiquetas de privacidad de las tiendas.** Lo que solo se procesa en el dispositivo no cuenta como "recogido" ni para Apple ni para Google. Hay que decidir con cuidado cómo declarar el **reproductor de YouTube**: es código web que carga la app y Google recibe datos.
4. **Reproductor de YouTube:** la norma "Required Minimum Functionality" pide que el `Referer` (el `baseUrl` del WebView en `partido/video/[id].tsx`, hoy `https://basketstats.app`) sea el **identificador de la app** en la tienda. Cambiarlo cuando se decida el identificador (bundle ID / package).
5. Revisión por un profesional (abogado o gestoría) antes de la primera venta: recomendable, sobre todo por los datos de menores y la parte fiscal.

---

## 8. Publicación, cuentas y aspectos legales/fiscales

- Cuenta Apple Developer (99 $/año) y Google Play (25 $ una vez): el usuario las paga sin problema. **Sacar la de Apple cuando haga falta (fase C de pruebas)**, no antes.
- Comisión de las tiendas: 15 % (programa de pequeños desarrolladores).
- **Se puede publicar en App Store sin Mac:** EAS Build (compila en la nube) + EAS Submit + App Store Connect (web). Capturas desde iPhone/iPad reales. Plan gratuito de EAS con límite mensual de compilaciones (comprobar condiciones actuales).
- Cuenta de **persona física** → en la tienda aparece el nombre del usuario.
- **DSA (UE):** vendedor debe mostrar públicamente dirección, teléfono y email. Valorar oficina virtual/apartado si no quiere su dirección personal.
- **Fiscalidad (orientativo, consultar gestoría antes de la primera venta):** alta en Hacienda (036 + ROI), IRPF (130 trimestral + renta), IVA lo gestionan Apple/Google al consumidor (operación B2B intracomunitaria → 303/349 informativos), formulario W-8BEN para Apple. Seguridad Social (RETA): la "regla del SMI" es jurisprudencial, no oficial; tarifa plana ~80 €/mes. Mientras se desarrolla no hay que hacer nada. Guardar facturas de gastos de la app.

---

## 9. Tecnología

| Pieza | Elección |
|---|---|
| Framework | **React Native + Expo** (SDK **58**), **TypeScript**. Elegido por poder desarrollar desde Windows y compilar iOS en la nube. |
| Gráficos | `react-native-svg` (balón, escudo, futuro mapa de tiro). |
| Web (previsualización en portátil) | `react-dom`, `react-native-web`, `@expo/metro-runtime`. |
| Navegación | **Expo Router** (rutas en `src/app/`, cada archivo es una pantalla; `package.json` → `"main": "expo-router/entry"`). Alias de imports `@/` → `src/`. Pestañas **nativas** (`expo-router/native-tabs` + `expo-symbols` para los iconos de Android). |
| Estilos | Provisionales, centralizados en `src/theme.ts` (colores, espaciados, radios, ancho máximo en tablet). |
| Base de datos local | **SQLite** (`expo-sqlite`), archivo `basketstats.db`. `SQLiteProvider` en `_layout.tsx` + migraciones con `PRAGMA user_version` en `src/db/database.ts` (**versión 3**). IDs UUID (`expo-crypto`). Tablas: `teams`, `seasons`, `settings` (v1) · `players`, `season_players`, `matches`, `match_players` (v2) · `events` (jugada a jugada), `trainings` y columnas de reloj/vídeo/estadísticas en `matches` y `season_players.active` (v3). Todo cuelga del equipo con `ON DELETE CASCADE`. |
| Pruebas | **Jest 30 + `jest-expo`** (`npm test`), **sql.js** (SQLite real en el portátil) y **@testing-library/react-native 14** (pantallas). Pruebas en `__tests__/*-test.ts(x)`; simulacros de lo nativo en `jest.setup.tsx`; utilidades en `test-utils/`. Detalle en [PRUEBAS.md](PRUEBAS.md). |
| Lint | **ESLint 9 + `eslint-config-expo`** (`npx expo lint`), configurado en `eslint.config.js` (ignora `dist/` y `.expo/`). |
| Imágenes | `expo-image-picker` (cámara/galería), `expo-image-manipulator` (reducir/comprimir), `expo-file-system` (guardar en documentos). Lógica en `src/lib/images.ts`. La BD guarda la ruta completa, pero **al mostrar o leer una imagen se recalcula con la carpeta actual** (`src/lib/imagePaths.ts` + `imageUri.ts`): en iPhone la carpeta de la app cambia al actualizarla o al restaurar desde iCloud. |
| Copia de seguridad | `expo-document-picker` (elegir el archivo) + `expo-sharing` + `expo-file-system`. Ver §5. |
| Bloqueo | `expo-secure-store` (PIN cifrado en el llavero) + `expo-local-authentication` (Face ID / huella / código del móvil). Ver §5.1. |
| Plataformas | **iOS y Android (móvil y tablet) por igual.** Cada cambio se empaqueta para ambos (`expo export --platform android --platform ios`). La **vista web** ya **no** sirve para probar pantallas con base de datos (SQLite en web requiere configuración extra que no compensa): se prueba en los dispositivos. |
| PDF / compartir | `expo-print` (HTML → PDF; las imágenes van en base64 por limitación de iOS) + `expo-sharing` (menú Compartir). Imagen del resultado con `react-native-view-shot`. |
| Partido en directo | `expo-keep-awake` (pantalla siempre encendida). |
| Vídeo (v2) | `react-native-webview` (YouTube con su API para saltar) y `expo-video` (vídeos del móvil o .mp4). El vídeo nunca se guarda en la app. |
| Pagos | StoreKit / Play Billing nativos (requerirá *development build*, no funciona en Expo Go) — previsto. |
| Compilación / publicación | EAS Build + EAS Submit. |
| Control de versiones | Git + repositorio **privado** en GitHub: https://github.com/vanteordev/basket-stats (rama `main`). Autoría con email `noreply` de GitHub. Código propietario (ver `LICENSE`). |

Reglas de Expo del proyecto en [AGENTS.md](../AGENTS.md) (usar siempre `npx expo install`, consultar la documentación de la versión del SDK, no editar `ios/` ni `android/` a mano, pasar `tsc` antes de dar algo por terminado).

---

## 10. Cómo se prueba la app

| Fase | Dónde | Para qué |
|---|---|---|
| A | Portátil: navegador (`w` en la terminal de Expo) y emulador Android (Android Studio) | Ajustes rápidos de diseño. No hay simulador iOS en Windows. |
| B | **Expo Go** en móvil/tablet (escanear QR) | Primeras fases; cambios en vivo en 1-2 s. |
| C | **Development build** (EAS) instalada en el dispositivo | Cuando haga falta código nativo (compras, ciertos reproductores de vídeo). iOS: cuenta de desarrollador + registrar dispositivos + "Modo desarrollador". Android: .apk directo. |
| D | **TestFlight** / prueba interna de **Google Play** | Como un usuario real; beta con 3-5 entrenadores conocidos. |

Requisitos: portátil y móvil en la **misma Wi-Fi** (o `npx expo start --tunnel`); permitir Node.js en el firewall (redes privadas).

---

## 11. Entorno de desarrollo (portátil Windows 11 del usuario)

Instalado el 2026-11-24 con `winget`:
- **Node.js LTS v26.13.1** (npm 11.20.0)
- **Git 2.56.1**
- **GitHub CLI (gh) 2.105.0** — `C:\Program Files\GitHub CLI\gh.exe`

Notas importantes:
- Tras instalar programas, **la terminal de VS Code no los reconoce hasta reiniciar VS Code** o refrescar el PATH en esa terminal con:
  ```powershell
  $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
  ```
- PowerShell bloquea por defecto los scripts `.ps1` de npm (`npx.ps1`). Solución única para el usuario: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. Desde las herramientas de Claude se usa `npx.cmd` para evitarlo.
- Las herramientas de Claude no heredan el PATH actualizado: anteponer el refresco de PATH en cada comando que use node/git/gh.

Arrancar la app:
```powershell
cd basket-stats
npx expo start        # QR para Expo Go; 'w' abre el navegador
```

---

## 12. Estructura del código

```
basket-stats/
├─ __tests__/              ← 329 pruebas: lógica pura, BD real (db-test) y pantallas (screen-*-test)
├─ test-utils/             ← sql.js como BD de prueba, datos de ejemplo, generador de jugadas
├─ jest.setup.tsx          ← simulacros de lo nativo para las pruebas
├─ src/
│  ├─ app/                 ← pantallas (Expo Router: cada archivo = una ruta)
│  │  ├─ _layout.tsx       ← raíz: SQLiteProvider + CurrentTeamProvider + Stack (títulos de cabecera)
│  │  ├─ index.tsx         ← Carga (2 s mín.) → /equipos si hay equipos, si no /bienvenida
│  │  ├─ bienvenida.tsx    ← Diapositivas (primer uso; ?repaso=1 desde Ajustes → vuelve atrás)
│  │  ├─ empezar.tsx       ← Crear equipo / Restaurar copia (solo primer uso)
│  │  ├─ equipos.tsx       ← Elegir equipo (+ añadir, ✏️ editar)
│  │  ├─ equipo/
│  │  │  ├─ nuevo.tsx, creado.tsx, editar/[id].tsx
│  │  │  ├─ temporadas.tsx       ← 6. Temporadas (ver/cambiar/borrar)
│  │  │  └─ temporada-nueva.tsx  ← 6. Nueva temporada (¿quién sigue?)
│  │  ├─ jugador/
│  │  │  ├─ nuevo.tsx            ← 2. Alta de jugador (+ "Guardar y añadir otro")
│  │  │  ├─ [id].tsx             ← 3. Ficha de jugador
│  │  │  └─ editar/[id].tsx      ← 2. Editar / dar de baja / borrar
│  │  ├─ partido/preparar.tsx    ← 5. Nuevo partido / preparación (4 pasos; ?id= edita)
│  │  ├─ copia-seguridad.tsx     ← 7
│  │  ├─ restaurar.tsx           ← 8
│  │  ├─ bloqueo.tsx, pin.tsx    ← 9 (pin: crear / cambiar / desactivar)
│  │  ├─ privacidad.tsx          ← 10 (incluye Borrar todos los datos)
│  │  ├─ suscripcion.tsx         ← 11 (?paywall=1 al primer "Nuevo partido")
│  │  ├─ ayuda.tsx               ← ayuda y preguntas frecuentes (buscador) + Escríbenos
│  │  ├─ legal/[doc].tsx         ← política de privacidad (`privacidad`) y condiciones de uso (`condiciones`)
│  │  ├─ (tabs)/           ← pestañas del equipo elegido
│  │  │  ├─ _layout.tsx    ← barra de pestañas; sin equipo → Redirect a /equipos
│  │  │  ├─ inicio.tsx     ← Nuevo partido, próximo/último partido, accesos rápidos
│  │  │  ├─ plantilla.tsx  ← 1. Plantilla
│  │  │  ├─ partidos.tsx   ← 4. Lista de partidos
│  │  │  ├─ estadisticas.tsx ← 12. Estadísticas (Equipo/Jugadores/Quintetos/Análisis)
│  │  │  └─ ajustes.tsx
│  │  ├─ partido/directo/[id].tsx  ← 2. Partido en directo
│  │  ├─ partido/[id].tsx          ← 4. Resumen (análisis, box score, rival, avanzadas, quintetos, tiro)
│  │  ├─ partido/jugadas/[id].tsx  ← 5. Jugada a jugada (corregir, borrar, añadir olvidadas)
│  │  ├─ partido/imagen/[id].tsx   ← 9. Imagen del resultado
│  │  ├─ partido/video/[id].tsx    ← 15. Vídeo sincronizado
│  │  ├─ comparar-temporadas.tsx
│  │  ├─ entrenamientos/           ← 14. index, ejercicios, ejercicio/[id], nuevo (planificador), [id]
│  │  └─ proximamente.tsx  ← provisional (ya sin uso; se puede borrar)
│  ├─ components/          ← piezas reutilizables (no son rutas)
│  │  ├─ LoadingScreen, TeamBadge, TeamForm, TeamHeader, TabScreen, ConfirmDeleteModal (con confirmLabel)
│  │  ├─ Screen.tsx        ← contenedor de pantallas con cabecera: scroll, teclado, ancho máx., pie fijo
│  │  ├─ SettingsList.tsx  ← Section, Row, SwitchRow (listas tipo ajustes) + tipo IconName
│  │  ├─ PlayerForm.tsx    ← formulario de jugador (alta y edición)
│  │  ├─ PlayerAvatar.tsx  ← foto redonda o círculo con el dorsal
│  │  ├─ MatchCard.tsx     ← tarjeta de partido (Partidos, Inicio)
│  │  ├─ StatTile.tsx      ← StatTile + StatGrid (casillas de estadística, "—" sin datos)
│  │  ├─ EmptyState.tsx, Notice.tsx, ComingSoon.tsx
│  │  ├─ PrimaryButton.tsx (primary/secondary/danger, disabled, loading), SmallButton.tsx
│  │  └─ form.tsx          ← Field, TextField, ChipGroup, SectionTitle
│  ├─ context/CurrentTeam.tsx ← equipo y temporada actuales (selectTeam, selectSeason, refresh, clear)
│  ├─ context/Lock.tsx     ← bloqueo: tapa la app al abrirla / al volver (useLock: config, reload, lockNow)
│  ├─ components/lock/     ← PinPad (teclado) y LockScreen (pantalla de bloqueo, PIN olvidado)
│  ├─ components/BackupReminder.tsx ← aviso de copia en Inicio
│  ├─ db/
│  │  ├─ database.ts       ← migraciones (v1 equipos/temporadas/ajustes, v2 jugadores/partidos)
│  │  ├─ teams.ts          ← equipos, temporadas (listar/crear copiando plantilla/borrar), ajustes, borrar todo
│  │  ├─ players.ts        ← jugadores y plantillas por temporada, posiciones, mano
│  │  └─ matches.ts        ← partidos, convocatoria, tipos, modos de rival, plantillas de stats
│  ├─ lib/stats/           ← catalog, events, engine, live, season, analysis, columns, court, fullCourt, compare, reference, resultCard, charts (PURAS)
│  ├─ lib/pdf/             ← html.ts (plantillas) + charts.ts (gráficas en SVG), puras, + share.ts (PDF y Compartir)
│  ├─ lib/training/        ← drills (biblioteca) + warmups (calentamientos con fuente) + equipment (material) + planner (puro)
│  ├─ lib/video.ts         ← enlaces y sincronización de vídeo (puro)
│  ├─ lib/legal/           ← owner.ts (DATOS DEL TITULAR, pendientes) + documents.ts (privacidad y condiciones; PUROS)
│  ├─ lib/help/faq.ts      ← preguntas frecuentes y buscador (PURO)
│  ├─ lib/support.ts       ← contactar (correo), valorar, abrir enlaces
│  ├─ lib/backup/          ← format.ts (archivo de copia, recordatorio; PURO) + files.ts (crear, compartir, elegir, restaurar)
│  ├─ lib/lock/            ← logic.ts (PURO), pause.ts (cámara/Compartir no bloquean), store.ts (PIN en el llavero, biometría)
│  ├─ lib/imagePaths.ts, imageUri.ts ← rutas de las fotos válidas aunque cambie la carpeta de la app
│  ├─ components/live/     ← FullCourt (campo completo del directo) y ventanas (dorsal rival, cambios, menú)
│  ├─ components/charts/Charts.tsx ← anillos de tiro animados, reparto de puntos, comparativa, anotadores
│  ├─ components/training/ ← DrillCard (tarjeta de ejercicio) y KitPicker (material disponible, se recuerda por equipo)
│  ├─ components/stats/    ← tablas, análisis, quintetos, mapa de tiro, gráficas
│  ├─ db/events.ts, stats.ts, trainings.ts ← jugadas y reloj, cargar partidos calculados, entrenamientos
│  ├─ db/backup.ts         ← exportar / importar todas las tablas (copia de seguridad)
│  ├─ lib/                 ← lógica pura (con pruebas) y utilidades
│  │  ├─ dates.ts, seasons.ts, text.ts, validation.ts, matchRules.ts, colors.ts  ← PURAS (probadas)
│  │  ├─ images.ts         ← elegir/recortar/comprimir/guardar/borrar imágenes
│  │  ├─ soon.ts           ← comingSoon(): aviso "Próximamente" de botones aún sin función
│  │  └─ subscription.ts   ← suscripción SIMULADA + goToNewMatch() (paywall)
│  └─ theme.ts             ← diseño definitivo: COLORS, SPACING, RADIUS, TYPE y createStyles() (letra y formas de Apple)
├─ docs/                   ← PROYECTO.md, BITACORA.md, PRUEBAS.md
├─ eslint.config.js, app.json, package.json, tsconfig.json
└─ CLAUDE.md, AGENTS.md
```

---

## 13. Decisiones pendientes

- Nombre comercial de la app y **logo** (para el final, ver §14 "Para el final").
- Lista detallada de estadísticas a registrar y calcular.
- Precio de la suscripción mensual.
- Diseño detallado de cada pantalla (se irá haciendo en orden de aparición).
- Contenido de la biblioteca de ejercicios.
- Política de privacidad / RGPD (al final).

---

## 14. Hoja de ruta: funcionalidades complejas (2026-11-25)

> ✅ = hecha el 2026-11-25 (1–9, 14 y 15 en la sesión 3; 10 y 11 en la sesión 4). **Pendientes: 12 y 13** (suscripción real y publicación). Antes, por petición del usuario: **ajuste visual y detalles finos**.

Las pantallas del MVP ya existen (§4). Para que la app esté **100 % funcional (v1)** faltan estas funcionalidades. Tamaño relativo: M (mediana) · L (grande) · XL (muy grande).

### A. Núcleo del partido (imprescindible)
| # | Funcionalidad | Qué incluye | Tamaño | Depende de |
|---|---|---|---|---|
| 1 | ✅ **Catálogo de estadísticas** | Qué se registra en Básico y Completo; personalización "a la carta"; dependencias y avisos de lo que se pierde (p. ej. sin pérdidas no hay posesiones ni ORtg/DRtg); pantalla "Elegir estadísticas". Decisión conjunta con el usuario. | M | — |
| 2 | ✅ **Partido en directo** | Reloj por periodos y prórrogas (arrancar, parar, corregir) · botonera rapidísima (tiros de 1/2/3 anotados/fallados, rebotes of./def., asistencias, pérdidas, recuperaciones, tapones, faltas) · cambios y quién está en pista · mapa de tiro (tocar en la cancha) · rival según el modo elegido · faltas de equipo (bonus) y tiempos muertos · deshacer/corregir · guardado jugada a jugada con hora real (para el vídeo v2) · recuperar el partido si se cierra la app · pantalla siempre encendida · diseño móvil y tablet · finalizar partido. | XL | 1 |
| 3 | ✅ **Motor de cálculo** | Box score, totales y promedios, avanzadas (posesiones, ORtg/DRtg, eFG%, TS%, % rebote…), +/-, quintetos (minutos juntos, a favor/en contra), valoración. Debe tolerar estadísticas no registradas. Con muchas pruebas unitarias. | L | 2 |
| 4 | ✅ **Fin de partido / resumen** | Marcador final, parciales por cuarto, box score de ambos equipos, líderes. | M | 3 |
| 5 | ✅ **Repaso jugada a jugada** | Lista de eventos con filtros; editar o borrar jugadas después del partido y recalcular. | M | 2, 3 |
| 6 | ✅ **Datos reales en las pantallas** | Ficha (estadísticas, partido a partido, mapa de tiro), Estadísticas (4 vistas), gráficas de evolución, comparar temporadas, último partido en Inicio. | M | 3 |
| 7 | ✅ **Análisis automático (motor de reglas)** | Frases post partido y de temporada, comparación victorias/derrotas. Las reglas las valida el usuario. | L | 3 |

### B. Exportar y compartir
| # | Funcionalidad | Qué incluye | Tamaño | Depende de |
|---|---|---|---|---|
| 8 | ✅ **PDF** | Ficha del jugador, informe de temporada y plantilla (`expo-print` + menú Compartir). | M | 3 |
| 9 | ✅ **Imagen del resultado para redes** | Generar la imagen del partido y compartirla. | M | 4 |

### C. Datos y seguridad
| # | Funcionalidad | Qué incluye | Tamaño | Depende de |
|---|---|---|---|---|
| 10 | ✅ **Copia de seguridad real** | Archivo único con base de datos y fotos · compartirlo · importarlo con el selector de archivos · comprobar versión y sustituir datos · recordatorio a los 15 días · comprobar que entra en la copia automática de iCloud/Google. | L | — (mejor tras 2, cuando hay datos valiosos) |
| 11 | ✅ **Bloqueo real** | PIN guardado cifrado, Face ID/huella, bloquear al volver a la app pasado el tiempo elegido, qué pasa si se olvida el PIN. | M | — |

### D. Comercial y publicación
| # | Funcionalidad | Qué incluye | Tamaño | Depende de |
|---|---|---|---|---|
| 12 | **Suscripción real** | Compras en el propio dispositivo (StoreKit / Play Billing, sin servicios intermediarios), mes gratis, restaurar compras, comprobar el estado sin internet. Requiere development build y cuentas de desarrollador. | L | — |
| 13 | **Preparar la publicación** | Nombre comercial, icono y pantalla de inicio, rediseño visual (color del equipo en toda la app), política de privacidad y etiquetas de las tiendas, capturas, EAS Build/Submit, beta con entrenadores. | L | todo lo anterior |

### Pequeñas (no complejas)
Ayuda/preguntas frecuentes, contacto (email), valorar la app, textos legales, enlace "Gestionar suscripción".

### v2
- ✅ **14. Biblioteca de ejercicios + planificador por asistencia**, enlazada con las debilidades del análisis (contenido del usuario). L.
- ✅ **15. Vídeo enlazado y sincronizado** (Drive/YouTube, sincronizar un punto, saltar a cada jugada). L.

### Para el final (pedido por el usuario el 2026-11-25)
- **Logo y nombre de la app**, y ponerlos donde convenga:
  - en la **imagen del resultado para redes** (hoy pone "Basket Stats" abajo);
  - en el pie de **todos los PDF** (hoy, "Generado con Basket Stats");
  - en el icono de la app y la pantalla de arranque del sistema;
  - en la pantalla de carga, la bienvenida y la ficha de la tienda.

### Qué falta (revisión del 2026-11-25, además del pago y la publicación)
- ✅ **Ayuda y preguntas frecuentes**, **Contactar** y **Valorar la app** (hechos el 2026-11-25):
  - Ayuda: 30 preguntas en 8 grupos, con buscador (`lib/help/faq.ts`);
  - Contactar: abre el correo con el asunto y la versión de la app y del sistema;
  - Valorar: abre la ficha de la tienda para escribir una reseña (`ios.appStoreUrl` / `android.playStoreUrl` en `app.json`, que se ponen al publicar). Hasta entonces avisa de que podrá valorarse cuando esté publicada.
- ✅ **Política de privacidad** y **condiciones de uso** redactadas (§7). Faltan los datos del titular y publicarlas en una web.
- **Suscripción**: "Restaurar compras" y "Gestionar suscripción" van con los pagos reales (12). Son los únicos botones que quedan con "Próximamente".
- **Capturas de la guía de copia automática** (iCloud / Google): pendientes desde la copia de seguridad.
- **Detalles finos de estilo**:
  - ✅ títulos grandes y barra de pestañas de cristal de iOS 26 (§4.3);
  - ✅ imagen del resultado: "¡VICTORIA!" se queda así (decisión del usuario); en una derrota, grises neutros y nada de rojo; jugador destacado por valoración;
  - queda: avisos que solo informan como alertas.
- **Color del equipo en la app**: el escudo y el color ya salen en la carga, los PDF y la imagen. El resto de la app usa el naranja (decisión del diseño definitivo). Queda por decidir si se usa en más sitios.
- **Validar contenidos con el entrenador**: ejercicios (50) y umbrales del análisis (`RULES`).
- **Pruebas manuales en el móvil** (PRUEBAS.md §3) y **development build** para Face ID y pagos.

### Orden recomendado
1 → 2 → 3 → 4 → 5 → 6 → 7 (con esto la app ya sirve en un partido real) → 10 (antes de la beta, para que nadie pierda datos) → 8 → 11 → 9 → 12 → 13.

## 15. Comparar con una referencia y puntos débiles (decidido por Claude el 2026-12-11 tras el OK del usuario a la idea; a validar probándolo)

Origen: reel 55 de `Proyectos/_inspiracion` (un "entrenador de tenis con IA" que comparaba los golpes de dos amigos con
los de profesionales y encontraba los puntos débiles de cada uno). El usuario aprobó el 2026-12-11 aplicarlo; el
detalle lo decidió Claude siguiendo la propuesta, adaptado a la regla de todo local (sin vídeo ni IA externa).

- **Dónde:** ficha del jugador, bloque **"Comparado con"** después del mapa de tiro (solo si ha jugado partidos esta
  temporada), y en el **PDF de la ficha**.
- **Referencias:** la **media del equipo** en la temporada (todos los tiros del equipo) y, si el jugador tiene
  **temporada anterior**, él mismo en esa temporada (se elige con dos botones; sin temporada anterior no se pregunta).
- **Qué se compara:** porcentajes de tiro. Con mapa de tiro, las **4 zonas** (pintura, media distancia, triple
  esquina, triple frontal); sin él, **tiros de 2 y triples**. Siempre los **tiros libres**.
- **Mapa de calor por zonas:** cada zona en verde si está 5 puntos o más por encima de la referencia, en rojo si está
  5 o más por debajo, neutra si se parece y gris con "pocos tiros" si el jugador tiene menos de 5 intentos o la
  referencia menos de 10. Siempre con la cifra, la diferencia escrita ("−14") y un icono: el color nunca va solo.
- **Puntos débiles:** como mucho **3 frases** con lo que más se aleja por debajo, con las cifras reales ("Tira el 38% en
  triples desde la esquina (5 de 13), frente al 52% del equipo."). Si no hay nada por debajo o faltan tiros, se dice.
- **Reglas fijas** en `src/lib/stats/reference.ts` (`REFERENCE_RULES`: 5 intentos, 10 de la referencia, 5 puntos, 3
  frases). Pruebas en `__tests__/reference-test.ts`.
- **No hecho (proponer si lo pide al probarlo):** una referencia que escriba el entrenador (por ejemplo, la media de la
  liga; necesitaría guardarla en la base de datos) y llevar los puntos débiles al repaso del partido y al análisis de
  temporada.
