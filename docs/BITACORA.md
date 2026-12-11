# Bitácora de desarrollo

> Registro cronológico y detallado de **todo lo que se hace** en el proyecto (qué, por qué, cómo, archivos tocados, comandos, estado y siguiente paso). Las entradas más recientes van **al final**.
> Las decisiones de producto vigentes están resumidas en [PROYECTO.md](PROYECTO.md); si algo de aquí contradice a PROYECTO.md, manda PROYECTO.md (está actualizado).

---

## 2026-11-24 — Sesión 1: definición del proyecto y arranque

### 1. Conversación de definición (sin código)
Se acordó el concepto, el alcance, lo descartado, el modelo de cobro, las copias de seguridad, el vídeo, la prueba en dispositivos y nociones fiscales. Todo está volcado en [PROYECTO.md](PROYECTO.md). Puntos clave:
- Todo local, sin login; suscripción mensual con 1 mes gratis gestionado por la tienda.
- Sin suscripción se puede hacer todo menos crear partidos nuevos; el paywall salta al primer "Nuevo partido".
- Descartado: alertas en directo, scouting de rivales, análisis de liga, multi-dispositivo.
- Rival registrable jugador a jugador, solo equipo o solo marcador (se elige al empezar el partido).
- Estadísticas a la carta con plantillas Básico/Completo y avisos de dependencias.
- Vídeo enlazado (Drive/YouTube) sincronizado con un único punto → guardar hora real en cada evento desde v1.
- Las pantallas se harán **en el orden en que aparecen al usuario**.

### 2. Instalación del entorno (Windows, con winget)
- No había Node.js → `winget install --id OpenJS.NodeJS.LTS -e` → **Node v26.13.1**, npm 11.20.0.

### 3. Creación del proyecto Expo
- Comando: `npx.cmd --yes create-expo-app@latest basket-stats --template blank-typescript` (en `C:\Users\ftrel\Documents\Proyectos\Apps`).
- Resultado: plantilla `blank-typescript@sdk-58` → **Expo SDK 58**. Incluye `AGENTS.md` con reglas de Expo para agentes de IA.
- Dependencias añadidas: `npx.cmd expo install react-native-svg react-dom react-native-web @expo/metro-runtime`.

### 4. Pantalla de carga (prueba de concepto del ciclo de desarrollo)
Petición: balón que no se mueve de su sitio pero parece rodar, texto "Cargando..." y escudo del equipo (genérico hasta que el usuario suba el suyo).

Archivos:
- **Nuevo** `src/components/LoadingScreen.tsx`
  - Prop `teamLogoUri?: string | null`: si hay URI muestra `<Image>`, si no un **escudo SVG genérico** con el texto "TU EQUIPO" (componente interno `GenericShield`).
  - **Balón:** SVG (círculo naranja `#E8772E` + costuras) dentro de un `Animated.View` que **rota 360° en bucle** (1400 ms, lineal; `useNativeDriver` salvo en web).
  - Truco visual de "rodar": la **sombra del suelo** (elipse) y el **brillo** (gradiente radial superpuesto) **no rotan**; solo rotan las costuras → parece que rueda sin desplazarse.
  - Tamaños responsivos con `useWindowDimensions` (balón = 32 % del lado corto, máx. 180; escudo = 30 %, máx. 160).
  - Paleta: fondo `#0F1B2D`, texto `#F4F6FA`, escudo `#1E3A5F` con borde `#F2A65A`.
- **Modificado** `App.tsx`: renderiza `<LoadingScreen teamLogoUri={null} />` y `StatusBar` claro. (Provisional: aún sin Expo Router ni lógica de carga real.)

Verificación:
- `npx.cmd tsc --noEmit` → sin errores.
- `npx.cmd expo export --platform web` → empaqueta bien (287 módulos).
- Pendiente: que el usuario lo vea en su móvil con Expo Go.

Notas de entorno detectadas:
- La política de ejecución de PowerShell del usuario está sin definir (→ Restricted): `npx` fallará en su terminal hasta ejecutar `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
- Hay que reiniciar VS Code tras instalar programas para que la terminal los reconozca.

### 5. Git y GitHub
- Instalados: `winget install --id Git.Git -e` → **Git 2.56.1**; `winget install --id GitHub.cli -e` → **gh 2.105.0**.
- Inicio de sesión: debe hacerlo el usuario (es interactivo) con `gh auth login --hostname github.com --git-protocol https --web`.
- Primer intento del usuario falló: `gh` no reconocido porque su terminal de VS Code tenía el PATH antiguo → solución: refrescar PATH en la terminal o reiniciar VS Code (ver PROYECTO.md §11).
- Segundo intento: el login no llegó a completarse (no existía `%APPDATA%\GitHub CLI\hosts.yml`). Tercer intento OK → cuenta **`vanteordev`** (credencial en el keyring de Windows, protocolo https).
- Antes del primer commit:
  - `LICENSE`: la plantilla traía la **licencia MIT de Expo** (permitiría copiar el código) → **sustituida por un aviso propietario** "Todos los derechos reservados" a nombre de `vanteordev`.
  - `.gitignore`: añadido `.claude/settings.local.json` (ajustes locales de Claude Code de este ordenador).
  - **Nuevo** `.gitattributes`: `* text=auto eol=lf` + binarios de imagen/fuente → saltos de línea uniformes (evita los avisos LF/CRLF de Windows).
  - Revisado `.claude/settings.json` (venía de la plantilla): solo activa el plugin `expo@claude-plugins-official`. Se versiona.
- Configuración git **local del repo** (no global): `user.name = vanteordev`, `user.email = 243151284+vanteordev@users.noreply.github.com` (email `noreply` de GitHub, para no exponer el email personal). `gh auth setup-git` para que git use las credenciales de gh.
- `git init -b main` → primer commit → `gh repo create basket-stats --private --source . --remote origin --push`.
- **Repositorio privado:** https://github.com/vanteordev/basket-stats (rama `main`).
- **Norma a partir de ahora:** commit + push al terminar cada pantalla/fase (mensajes en español), actualizando esta bitácora en el mismo commit.

### Estado al final de la entrada
- ✅ Proyecto creado y pantalla de carga hecha.
- ✅ Repo privado en GitHub creado y con todo subido.
- ⏭️ Siguiente pantalla: **Bienvenida** (2-3 diapositivas saltables). Al hacerla, implantar **Expo Router** (`src/app/`).

---

## 2026-11-24 — Pantalla de carga: balón que bota

El usuario ya tiene la app corriendo en su móvil con Expo Go ✅. Pide: que el balón **bote** y que **gire más lento**. (Cambia la idea inicial de "balón que no se mueve de su sitio".)

Cambios en `src/components/LoadingScreen.tsx`:
- Constantes nuevas arriba del archivo para ajustar fácilmente:
  - `SPIN_DURATION_MS = 2400` (antes 1400) → una vuelta cada 2,4 s.
  - `BOUNCE_HALF_MS = 450` → subida 450 ms + bajada 450 ms (bote completo 0,9 s).
- Nuevo `Animated.Value` `bounce` (0 = suelo, 1 = punto más alto), en bucle `sequence`: sube con `Easing.out(quad)` (frena) y baja con `Easing.in(quad)` (acelera) → efecto de gravedad.
- Altura del bote: `bounceHeight = ballSize * 0.5`.
- **Aplastamiento** al tocar el suelo (`SQUASH = 0.12`): en el primer 8 % del recorrido `scaleY` 0.88 y `scaleX` 1.096. Como la escala se aplica desde el centro, se compensa con un `translateY` extra (`ballSize * 0.46 * SQUASH`) para que la base siga tocando el suelo.
- **Sombra**: ya no es fija; está en un `Animated.View` que se encoge (`scale` 1 → 0.55) y se aclara (`opacity` 0.4 → 0.15) cuando el balón sube. No se desplaza.
- Estructura: un "escenario" de alto `bounceHeight + ballSize + shadowHeight/2`; sombra anclada abajo; balón en `position: absolute` con su base en el centro de la sombra (`bottom = shadowHeight/2 - ballSize*0.04`, por el margen del 4 % del círculo en el SVG).
- El **brillo** bota con el balón (está dentro del mismo `Animated.View` exterior) pero **no gira** (solo rota el `Animated.View` interior de las costuras).
- Todas las animaciones usan `useNativeDriver` (salvo en web) → fluidas aunque el hilo de JS esté ocupado.

Verificación: `npx.cmd tsc --noEmit` sin errores. Lo comprueba el usuario en su móvil (recarga en vivo).

Estado: ✅ pantalla de carga con bote. ⏭️ Siguiente: **Bienvenida** + implantar **Expo Router**.

---

## 2026-11-24 — Decisiones de equipo + Expo Router + pantallas 2 y 3

### Decisiones del usuario (volcadas en PROYECTO.md §4.1 y §4.2)
- Acepta todas las propuestas sobre el registro de equipo: **varios equipos por usuario**, **temporadas** dentro de cada equipo (copiar plantilla al cambiar), datos obligatorios solo nombre + categoría, **color principal** que personaliza la app, añadir jugadores tras crear el equipo.
- **Escudo redondo** en lugar de la forma de escudo clásica.
- Pantalla 4 (crear equipo) necesitará **permisos de cámara y galería** (escudo y fotos de jugadores).
- **Todo lo visual es provisional**: primero un **MVP** con todas las pantallas y funciones; después se rediseñará estilo, colores, animaciones y disposición.

### Implantación de Expo Router
- Consultada la documentación oficial de instalación (SDK 58) antes de tocar nada.
- `npx.cmd expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar` → añadió automáticamente los plugins `expo-router` y `expo-status-bar` en `app.json`.
- `package.json`: `"main"` de `index.ts` → **`"expo-router/entry"`**.
- `app.json`: añadido `"scheme": "basketstats"` (necesario para enlaces/navegación) y `"experiments": { "typedRoutes": true }` (rutas tipadas).
- `tsconfig.json`: alias `"@/*": ["./src/*"]` → imports tipo `@/components/...`.
- **Eliminados** `index.ts` y `App.tsx` (ya no son el punto de entrada; con `git rm`).
- Rutas en `src/app/`.

### Archivos nuevos
- `src/theme.ts` — `COLORS`, `SPACING`, `RADIUS`, `MAX_CONTENT_WIDTH` (560, para que en tablet el contenido no se estire). Provisional y centralizado.
- `src/components/TeamBadge.tsx` — **escudo redondo**: si hay `logoUri` muestra la imagen recortada en círculo con borde; si no, SVG genérico (círculo con doble aro y "TU EQUIPO").
- `src/components/PrimaryButton.tsx` — botón grande (mín. 52 px de alto, fácil de pulsar en el banquillo), variantes `primary` / `secondary`.
- `src/app/_layout.tsx` — `Stack` con `headerShown: false`, fondo del tema, animación `fade`; la ruta `proximamente` sí muestra cabecera con "atrás". `StatusBar` clara.
- `src/app/index.tsx` — **Pantalla 1**: muestra `LoadingScreen` un mínimo de 2 s (`MIN_LOADING_MS`) y hace `router.replace('/bienvenida')` (replace → no se puede volver atrás a la carga). TODO futuro: abrir BD y si ya hay equipo ir a inicio.
- `src/app/bienvenida.tsx` — **Pantalla 2**: `ScrollView` horizontal con `pagingEnabled` y 3 diapositivas (icono emoji en círculo + título + texto, provisionales): "Tu estadística desde el banquillo", "Análisis que se entiende", "Todo en tu móvil". Puntos indicadores (el activo es alargado), botón "Siguiente" (en la última "Empezar"), "Saltar" arriba a la derecha (oculto en la última). El índice se calcula en `onScroll` (funciona también en web). Ambos llevan a `router.replace('/empezar')`.
  - Nota técnica RN 0.88: el ref de `ScrollView` se tipa como **`ScrollViewInstance`** (importado de `react-native`), no `ScrollView`.
- `src/app/empezar.tsx` — **Pantalla 3**: escudo genérico + "¿Cómo quieres empezar?" + 2 tarjetas pulsables (`OptionCard`): **"Crear mi equipo"** (destacada con borde de color) y **"Restaurar una copia de seguridad"**. De momento ambas hacen `router.push` a `/proximamente` con `titulo`.
- `src/app/proximamente.tsx` — pantalla provisional "🚧 Próximamente" con cabecera y botón atrás; título por parámetro. Se eliminará cuando existan todas las pantallas.

### Archivos modificados
- `src/components/LoadingScreen.tsx` — usa `TeamBadge` (redondo) y `COLORS` de `@/theme`; eliminados `GenericShield` y la paleta local.

### Verificación
- `npx.cmd tsc --noEmit` → sin errores (tras corregir el tipo del ref).
- `npx.cmd expo export --platform web` → empaqueta las 5 rutas correctamente.
- `npx.cmd expo-doctor` → **20/20 comprobaciones OK**.
- Pendiente: prueba del usuario en el móvil. **Importante:** al haber cambiado el punto de entrada, hay que **parar Expo (Ctrl+C) y arrancar con `npx expo start --clear`**.

### Siguiente paso
**Pantalla 4 — Crear equipo**: formulario (nombre, categoría, escudo, color, etc.), permisos de cámara/galería (`expo-image-picker`, con textos de permiso en `app.json`), recorte redondo del escudo, y **almacenamiento local** (introducir SQLite: `expo-sqlite`). Comentarlo antes con el usuario.

---

## 2026-11-24 — Pantalla 4: Crear equipo + base de datos local + arranque inteligente

### Decisiones del usuario
- **Categorías:** solo **Infantil, Cadete, Junior, Sénior y Otra** (fuera Premini, Minibasket, Preinfantil, Sub-22, Veteranos). Con "Otra" se escribe el nombre.
- **Color del equipo:** paleta de 12 colores (aprobada).
- Confirmado: bienvenida y "¿Cómo quieres empezar?" **solo en el primer uso**; después la app abre directamente el equipo.
- Recordatorio del usuario: **se desarrolla para iOS y Android por igual** → cada cambio se empaqueta y revisa para ambas plataformas.

### Librerías (consultada antes la documentación de SDK 58)
`npx.cmd expo install expo-sqlite expo-image-picker expo-image-manipulator expo-file-system expo-crypto`
- `expo-sqlite` añadió su plugin a `app.json` automáticamente.
- `app.json`: plugin `expo-image-picker` con `photosPermission` y `cameraPermission` en español y `microphonePermission: false` (bloquea el permiso de micrófono en Android).
- Todas incluidas en **Expo Go** → se puede probar sin development build.

### Base de datos (`src/db/`)
- `database.ts`: `DATABASE_NAME = 'basketstats.db'`, `migrateDbIfNeeded(db)` (patrón oficial con `PRAGMA user_version`, `DATABASE_VERSION = 1`). Activa `foreign_keys` en **cada** apertura (SQLite no lo recuerda) y `journal_mode = WAL`. Tablas v1:
  - `teams` (id UUID, name, category, category_other, gender, club, competition, coach, assistants, color, logo_path, created_at, updated_at)
  - `seasons` (id, team_id → teams ON DELETE CASCADE, name '2026/27', start_year, created_at) + índice por equipo
  - `settings` (key, value) — p. ej. `last_team_id`
  - Para cambiar el esquema en el futuro: subir `DATABASE_VERSION` y añadir bloque `if (version < N)`.
- `teams.ts`: `CATEGORIES`, `GENDERS`, tipos `Team`/`NewTeamInput`, `currentSeason()` (desde julio cuenta ya la temporada siguiente), `createTeam()` (transacción: equipo + primera temporada + `last_team_id`), `getTeam()`, `countTeams()`, `getStartupTeam()` (último usado o el más reciente; null si no hay), `categoryLabel()`, `getSetting()`/`setSetting()`.
- `_layout.tsx`: todo envuelto en `<SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded}>`; pantallas usan `useSQLiteContext()`.

### Imágenes (`src/lib/images.ts`)
- `pickSquareImage('camera' | 'library')` → recorte cuadrado (`allowsEditing`, `aspect [1,1]`; en iOS el recorte siempre es cuadrado), reduce a **512 px** máx. y guarda JPEG **70 %** (en caché) con `ImageManipulator.manipulate().resize().renderAsync().saveAsync()`. Devuelve `ok` / `canceled` / `denied`.
  - Cámara: `requestCameraPermissionsAsync()` antes de abrirla. Galería: sin permiso (selector del sistema, iOS y Android).
- `persistImage(tempUri, 'logos'|'players')` → copia a `Paths.document/images/<carpeta>/<uuid>.jpg` (la caché la puede borrar el sistema). **Ojo SDK 58:** `File.copy()` es **asíncrono** (existe `copySync`).
- `deleteImage(uri)`, `openAppSettings()` (`Linking.openSettings()`).
- La imagen solo se copia a documentos **al guardar** el equipo → elegir varias veces no deja basura permanente.

### Componentes
- `TeamBadge.tsx`: nuevas props `color` (aro / relleno) e `initials`; el genérico usa el color del equipo con texto blanco o negro según contraste (`readableTextColor`). Nueva función `teamInitials(name)` ("Club Baloncesto Alcalá" → "CBA").
- `form.tsx` (nuevo): `Field` (etiqueta, *, error/ayuda), `TextField`, `ChipGroup` (píldoras, opcionalmente desmarcables), `SectionTitle`.
- `lib/colors.ts` (nuevo): `TEAM_COLORS` (12), `DEFAULT_TEAM_COLOR` (azul), `readableTextColor()`.
- `theme.ts`: añadido `COLORS.danger` y `HEADER_OPTIONS` (cabecera común con "atrás").
- `LoadingScreen.tsx`: nuevas props `teamColor` y `teamInitials` (muestra el escudo del equipo guardado).

### Pantallas
- `index.tsx` (carga): lee `getStartupTeam()`; muestra su escudo/color; tras ≥2 s → `/inicio` si hay equipo, `/bienvenida` si no.
- `empezar.tsx`: "Crear mi equipo" → `/equipo/nuevo`.
- `equipo/nuevo.tsx` (**pantalla 4**, con cabecera "Nuevo equipo" y atrás):
  - Escudo: vista previa 120 px (con iniciales y color en directo), botones 📷 Cámara / 🖼️ Galería / Quitar, indicador de carga, aviso + "Abrir ajustes" si se deniega la cámara.
  - Nombre* (máx. 60), Categoría* (chips; "Otra" muestra campo de nombre), Color (12 muestras), Temporada* (autorrellenada, formato `2026/27` validado).
  - "Más datos (opcional)": Género (chips desmarcables), Club, Competición/liga, Entrenador/a, Ayudantes (separados por comas).
  - Validación al pulsar "Guardar equipo" con errores bajo cada campo. Guardar: copia el escudo → `createTeam()` → `router.replace('/equipo/creado?id=…')`.
  - `KeyboardAvoidingView` (`padding` en iOS, `height` en Android) + `keyboardShouldPersistTaps="handled"`. Ancho máx. en tablet.
- `equipo/creado.tsx`: escudo + "¡Equipo creado!" + nombre; **Añadir jugadores** (→ `/proximamente` por ahora) y **Más tarde** (→ `router.dismissAll()` + `replace('/inicio')`, para que "atrás" no vuelva al primer uso).
- `inicio.tsx` (**provisional**): escudo, nombre y categoría del equipo + "en construcción".

### Verificación
- `npx.cmd tsc --noEmit` → sin errores.
- `npx.cmd expo export --platform android --platform ios` → **Android (1295 módulos) e iOS (1322 módulos) empaquetan bien.**
- `npx.cmd expo-doctor` → 20/20 OK.
- **La vista web ya no sirve** para pantallas con BD (SQLite web necesitaría wasm + cabeceras COOP/COEP; no compensa). Pruebas en dispositivo.
- Pendiente: prueba del usuario en iPhone/Android (nuevas librerías → **reiniciar con `npx expo start --clear`**).

### Limitaciones conocidas / pendientes
- En Android, el botón físico "atrás" en "¡Equipo creado!" vuelve a "¿Cómo quieres empezar?" (el equipo ya está guardado). Se resolverá al rediseñar la navegación de inicio.
- No hay aún editar/borrar equipo, ni cambiar de equipo, ni color aplicado al resto de la interfaz.
- Para volver a ver el primer uso hay que borrar los datos de la app (en Expo Go: borrar datos de Expo Go o desinstalar/reinstalar).

### Siguiente paso
Diseñar con el usuario la **pantalla de inicio** (y desde ahí: jugadores, nuevo partido, cambiar/añadir equipo, ajustes).

---

## 2026-11-24 — Elegir equipo, editar/borrar equipo y pestañas del equipo

### Contexto y decisiones del usuario
- El usuario probó la pantalla 4 en **dos dispositivos** (uno con equipo creado y otro sin) → todo correcto. Se le recordó cómo probar en Android (Expo Go: escanear el QR **desde dentro de Expo Go**; emulador de Android Studio con la tecla `a`).
- Se le presentó el mapa completo de pantallas (ver PROYECTO.md §4) y una propuesta de **barra de pestañas** (Inicio, Plantilla, Partidos, Estadísticas, Ajustes) → aceptada.
- **Nueva decisión:** al abrir la app (con equipos) **primero se elige equipo**. En esa pantalla, **añadir/editar equipos muy accesible**. Borrar equipo con **confirmación segura escribiendo el nombre**.
- Pregunta: ¿suscripción por dispositivo o por cuenta? → **por cuenta** de Apple/Google (iPhone + iPad con el mismo Apple ID la comparten; Android igual con la cuenta de Google; no se comparte entre iOS y Android). Volcado en PROYECTO.md §3.
- **Idea para el final:** generar una **imagen del resultado del partido** para redes sociales / compartir. Anotada en PROYECTO.md §2.1 (sin detallar aún).

### Librerías
- `npx.cmd expo install @expo/vector-icons` (iconos Ionicons de la barra de pestañas; incluido en Expo Go, iOS y Android).
- `expo-doctor` avisó de que falta su dependencia `expo-font` → `npx.cmd expo install expo-font` (añadió su plugin a `app.json`). Sin ella la app podría fallar fuera de Expo Go.

### Base de datos (`src/db/teams.ts`)
- Nuevas: `listTeams()` (con `season_name` de la temporada más reciente, orden alfabético sin distinguir mayúsculas), `getCurrentSeason()`, `updateTeam()` (no toca la temporada), `deleteTeam()` (transacción; borra en cascada temporadas —y en el futuro jugadores, partidos…—; limpia `last_team_id` si era ese; devuelve la ruta del escudo para borrar el archivo).

### Estado global: equipo actual (`src/context/CurrentTeam.tsx`)
- `CurrentTeamProvider` (en `_layout.tsx`, dentro de `SQLiteProvider`) + hook `useCurrentTeam()` → `{ team, season, selectTeam(id), refresh(), clear() }`.
- Al arrancar lee `last_team_id`. `selectTeam` guarda `last_team_id` y carga equipo + temporada.

### Componentes nuevos / refactor
- `TeamForm.tsx`: el formulario de `equipo/nuevo.tsx` se extrajo a un componente compartido (props `initialValues`, `showSeason`, `submitLabel`, `onSubmit`, `footer`). Exporta `SEASON_PATTERN` y `TeamFormValues`. `nuevo.tsx` queda en ~40 líneas y ahora también hace `selectTeam()` del equipo creado.
- `SmallButton.tsx` (extraído; variantes `default` / `danger`).
- `ConfirmDeleteModal.tsx`: modal que solo activa "Borrar" cuando el texto escrito coincide con `confirmText` (normaliza espacios, mayúsculas y tildes). Reutilizable para futuros borrados (jugadores, partidos…).
- `TeamHeader.tsx`: escudo 56 px + nombre + "categoría · temporada" + botón **Cambiar** (`goToTeamSelection()`: `router.back()` o `replace('/equipos')`).
- `TabScreen.tsx`: contenedor de pestañas (SafeArea arriba, `TeamHeader`, contenido centrado con ancho máx., scroll opcional).
- `ComingSoon.tsx`: bloque "en construcción" dentro de pestañas.

### Pantallas
- `index.tsx`: con equipos → **`/equipos`** (antes `/inicio`).
- `equipos.tsx` (**Elegir equipo**): recarga la lista con `useFocusEffect` cada vez que se vuelve (tras crear/editar/borrar). Si no queda ninguno → `replace('/empezar')`. Tarjeta con borde izquierdo del color del equipo, "Último usado", indicador al abrir, botón ✏️ (44 px) → `/equipo/editar/[id]`. Abrir = `selectTeam()` + `router.push('/inicio')`. Botón fijo abajo "＋ Añadir equipo" → `/equipo/nuevo`. **Tablet (≥700 px de ancho): 2 columnas.**
- `equipo/editar/[id].tsx`: `TeamForm` sin temporada. Guardar: si el escudo cambió, guarda el nuevo y borra el archivo viejo; si es el equipo actual, `refresh()`; `router.back()`. "Zona peligrosa" → `ConfirmDeleteModal` (escribir el nombre). Al borrar: borra el escudo; si era el equipo abierto → `router.dismissTo('/equipos')` + `clear()`; si no → `back()`.
- `equipo/creado.tsx`: "Más tarde" ahora deja la pila `[equipos] → [inicio]` (`dismissAll` + `replace('/equipos')` + `push('/inicio')`). **Arreglado el "atrás" físico de Android** (`BackHandler` → hace lo mismo que "Más tarde").
- `(tabs)/_layout.tsx`: `Tabs` de expo-router, iconos Ionicons (contorno / relleno si está activa), colores del tema. Si no hay equipo actual → `<Redirect href="/equipos" />`. Nota de tipos: el `color` del icono llega como `ColorValue`.
- `(tabs)/inicio.tsx` (movido desde `src/app/inicio.tsx` con `git mv`): "🏀 Nuevo partido" (→ próximamente), "Último partido" (vacío), accesos rápidos 2×2 (`router.navigate` a cada pestaña).
- `(tabs)/ajustes.tsx`: secciones Equipo (Editar este equipo; Cambiar/añadir/editar equipos), Datos (Copia de seguridad), App (Bloqueo, Suscripción, Privacidad) — estas últimas a `/proximamente`.
- `(tabs)/plantilla.tsx`, `partidos.tsx`, `estadisticas.tsx`: `ComingSoon`.
- `_layout.tsx` raíz: registra `equipos`, `(tabs)`, `equipo/editar/[id]` (cabecera "Editar equipo").

### Verificación
- `npx.cmd tsc --noEmit` → OK.
- `npx.cmd expo export --platform android --platform ios` → **iOS (1329 módulos) y Android (1354) OK**.
- `npx.cmd expo-doctor` → 20/20 (tras instalar `expo-font`).
- Pendiente: prueba del usuario en dispositivos (librerías nuevas → `npx expo start --clear`).

### Siguiente paso
**Plantilla**: lista de jugadores + alta/edición de jugador (definir con el usuario los campos de la ficha).

---

## 2026-11-24 — Idea anotada: precio y varios dispositivos

Idea del usuario **para el final**: subir un poco el precio de la suscripción anunciando que con una misma cuenta se puede usar en varios dispositivos, aclarando que no se comparten los equipos. Anotada en PROYECTO.md §3 con el matiz de que "misma cuenta" no cruza entre iOS y Android. Sin cambios de código.

---

## 2026-11-25 — Sesión 2: todas las pantallas del MVP (1–12), pruebas unitarias y lint

### Petición del usuario
Aclarar qué hay hecho y qué falta, dejando aparte las funcionalidades complicadas. Se acordó una lista de 12 pantallas y un orden. El usuario pidió **hacerlas todas en esta sesión**, completas con sus botones y opciones aunque algunos aún no hagan nada, **centrándose en la navegación**. Al terminar, listar las pruebas unitarias. También aceptó los campos propuestos para el jugador.

### Criterio seguido
- Lo **sencillo funciona de verdad**: jugadores, plantillas por temporada, temporadas, preparación de partidos guardada, borrar todos los datos y el recordatorio de copia.
- Lo **complejo** (partido en directo, cálculos de estadísticas, PDF, copia real, PIN real, pagos) tiene su pantalla y sus botones. Esos botones muestran un aviso **"Próximamente"** con `comingSoon()` / `soon()` de `src/lib/soon.ts`. Para ver lo pendiente: buscar `soon(` en `src/`.
- **Suscripción simulada** (`src/lib/subscription.ts`, ajuste `dev_trial_started_at`): permite recorrer el flujo del paywall. Hay que sustituirla por StoreKit/Play Billing.

### Base de datos — migración v2 (`src/db/database.ts`, `DATABASE_VERSION = 2`)
Tablas nuevas:
- `players`: jugador del equipo, se conserva entre temporadas.
- `season_players`: plantilla de cada temporada con el dorsal de ese año (texto, para admitir 0 y 00).
- `matches`: partido con rival, fecha ISO, hora, local, tipo, pabellón, estado, modo del rival, plantilla de estadísticas, formato y marcador.
- `match_players`: convocatoria con dorsal y titular.

Todo cuelga del equipo o de la temporada con `ON DELETE CASCADE`. Los equipos existentes se migran solos.
- `db/players.ts` (nuevo): `POSITIONS`, `HANDS`, `listRoster`, `listFormerPlayers` (con `last_number`), `getPlayer`, `getPlayerNumber`, `isNumberTaken`, `createPlayer`, `updatePlayer`, `addToSeason` (upsert), `removeFromSeason`, `deletePlayer`, `listPlayerSeasons`.
- `db/matches.ts` (nuevo): `MATCH_TYPES`, `OPPONENT_MODES`, `STATS_TEMPLATES`, `createMatch`, `updateMatch`, `getMatch`, `getMatchPlayers`, `listMatches` (pendientes primero, por fecha), `getNextMatch`, `getLastPlayedMatch`, `deleteMatch`.
- `db/teams.ts`:
  - `deleteTeam` devuelve **todas** las imágenes (escudo y fotos de jugadores) para borrarlas.
  - Funciones nuevas: `deleteAllData`, `listSeasons` (con nº de jugadores y de partidos), `getSeason`, `createSeason` (copia los jugadores que siguen), `deleteSeason`.
  - `currentSeason` se movió a `lib/seasons.ts` y se reexporta.
- `context/CurrentTeam.tsx`:
  - Nuevo `selectSeason(id)` para ver otra temporada.
  - `refresh()` conserva la temporada que se está viendo; si se ha borrado, pasa a la más reciente.

### Lógica pura (con pruebas) en `src/lib/`
- `dates.ts`: `parseDisplayDate`, `formatDisplayDate`, `toIsoDate`, `formatMatchDate`, `ageOn`, `isValidTime`, `maskDateInput`, `maskTimeInput`. Las máscaras existen porque el teclado numérico no tiene "/" ni ":".
- `seasons.ts`: `SEASON_PATTERN`, `seasonName`, `currentSeason`, `parseSeason` (exige años seguidos), `nextSeason`.
- `text.ts`: `normalizeForCompare` (antes estaba dentro de ConfirmDeleteModal), `teamInitials` (antes en TeamBadge, que la reexporta), `playerFullName`, `playerShortName`.
- `validation.ts`: `isValidJerseyNumber`, `parseMeasure`, `isValidPin`.
- `matchRules.ts`: `DEFAULT_FORMAT`, `MAX_SQUAD` (12), `STARTERS` (5), `validateLineup` (errores y avisos), `formatMatchFormat`, `parseFormatNumber`, `matchOutcome`.
- `TeamForm` valida la temporada con `parseSeason`, que ahora rechaza `2026/29`. `equipo/nuevo.tsx` también la usa.

### Componentes nuevos
- `Screen`: contenedor de pantalla de pila con scroll, teclado, ancho máximo y pie fijo.
- `SettingsList`: `Section`, `Row` y `SwitchRow`.
- `EmptyState`, `Notice` (info / warning / danger / soon), `PlayerAvatar`, `PlayerForm`, `MatchCard`, `StatTile` y `StatGrid`.
- Cambios en componentes existentes:
  - `PrimaryButton`: variante `danger` y props `disabled` y `loading`.
  - `ConfirmDeleteModal`: prop `confirmLabel`.
- `lib/images.ts`: nueva función `deleteAllImages()`.

### Pantallas (rutas en `src/app/`)
1. **Plantilla** `(tabs)/plantilla.tsx`:
   - Lista por dorsal con foto o número.
   - Botón "Añadir jugador" y acceso a Temporadas.
   - Bloque plegable "Otros jugadores del equipo" con **Recuperar**. Si su dorsal está ocupado, lleva a editar.
   - Exportar plantilla en PDF (próximamente).
2. **Alta / edición de jugador** `jugador/nuevo.tsx` y `jugador/editar/[id].tsx` (formulario `PlayerForm`):
   - Obligatorios: nombre y dorsal. Validaciones de dorsal, fecha, altura (100–250) y peso (25–200). Dorsal único por temporada.
   - Botón "Guardar y añadir otro" con aviso "✅ Añadidos: …".
   - La edición incluye "Dar de baja en esta temporada" (Alert) y "Borrar jugador" (escribiendo su nombre).
3. **Ficha** `jugador/[id].tsx`:
   - Cabecera con dorsal, nombre, apodo, posición y edad.
   - Botones Editar, PDF y Compartir (estos dos, próximamente).
   - Estadísticas con "—", mapa de tiro, partido a partido vacío, datos, notas e historial por temporadas.
   - Si el jugador no está en la temporada, muestra aviso y "Dar de alta".
   - Si al volver el jugador ya no existe, sale sola.
4. **Partidos** `(tabs)/partidos.tsx`:
   - Balance V-D, chips de temporada (con 2 o más) y filtros Todos / Pendientes / Jugados.
   - Tarjetas `MatchCard`. Un partido pendiente abre su preparación; uno jugado, el resumen (próximamente).
5. **Preparar partido** `partido/preparar.tsx`, en 4 pasos (Datos, Convocatoria, Quinteto, Opciones):
   - Se puede saltar entre pasos. "Siguiente" valida el paso actual.
   - "Guardar para más tarde" exige solo el paso 1. "Empezar partido" valida todo y, si algo falla, lleva al primer paso con problemas; si no, va a "Próximamente: Partido en directo".
   - `?id=` edita un partido; el borrado está en el paso 4.
   - Al volver de "Añadir jugador" recarga la plantilla sin perder lo rellenado.
6. **Temporadas** `equipo/temporadas.tsx` y **Nueva temporada** `equipo/temporada-nueva.tsx`:
   - Lista con nº de jugadores y partidos; la que se está viendo, marcada. Borrar escribiendo su nombre.
   - Nueva temporada: "¿Quién sigue?" con todos marcados y el dorsal conservado.
7. **Copia de seguridad** `copia-seguridad.tsx`:
   - Muestra la última copia ("Nunca").
   - Crear (próximamente) / Restaurar.
   - Interruptor de recordatorio (se guarda en `settings.backup_reminder`).
   - Copia automática de iCloud/Google y guía paso a paso desplegable.
8. **Restaurar** `restaurar.tsx`:
   - Aviso rojo si ya hay equipos y ayuda "¿Dónde está mi copia?".
   - "Elegir archivo" (próximamente).
   - Enlazada desde el primer uso y desde Copia.
9. **Bloqueo** `bloqueo.tsx` y **PIN** `pin.tsx`:
   - Al activar el interruptor se abre crear PIN (4 cifras y repetirlo).
   - Opciones de biometría y "bloquear tras…".
   - Vista previa del desbloqueo con escudo y teclado.
   - Aviso de que está en preparación: no guarda el PIN ni bloquea.
10. **Privacidad** `privacidad.tsx`:
    - Textos sobre datos locales y menores, permisos y abrir los ajustes del móvil.
    - Política y condiciones (próximamente).
    - **Borrar todos los datos** escribiendo BORRAR: borra la BD y las imágenes y vuelve a `/empezar`. Primero navega y después hace `clear()`.
11. **Suscripción** `suscripcion.tsx`:
    - Modo ajustes: estado simulado y botón "Reiniciar simulación".
    - Modo paywall `?paywall=1`: "Empieza tu mes gratis" → preparar partido; "Ahora no" → atrás.
    - Lista de lo incluido, precio por definir, aviso de varios dispositivos, Restaurar compras y Gestionar (próximamente).
12. **Estadísticas** `(tabs)/estadisticas.tsx`:
    - Vistas Equipo (balance, por partido, tiro, avanzadas), Jugadores (tabla ordenable → ficha), Quintetos y Análisis (con un ejemplo de frase).
    - Informe PDF, gráficas, comparar temporadas y ejercicios (próximamente).

Navegación conectada:
- **Inicio**: "Nuevo partido" pasa por `goToNewMatch()` (paywall la primera vez). Añade aviso si no hay jugadores, "Próximo partido" y "Último partido".
- **Ajustes**: añade Temporadas, rutas reales para Copia / Bloqueo / Suscripción / Privacidad, sección Ayuda, "Ver otra vez la bienvenida" (`?repaso=1` → al terminar, `back()`) y versión.
- `empezar.tsx` → `/restaurar`.
- `equipo/creado.tsx` → "Añadir jugadores" deja la pila `[equipos] → [inicio]` y abre `/jugador/nuevo` encima.
- `_layout.tsx`: títulos de cabecera de todas las rutas nuevas.

### Pruebas unitarias (nuevo)
- Documentación consultada: docs.expo.dev/develop/unit-testing y router/reference/testing. En SDK 58, `jest-expo` requiere Jest 30, y los tests no pueden ir en `src/app/`.
- Instalación: `npx.cmd expo install jest-expo jest @types/jest "--" --dev`. Ojo: en PowerShell el `--` no llega y se instalaron como dependencias normales, así que **se movieron a mano a `devDependencies`**.
- `package.json`: scripts `test` (`jest`) y `test:watch`; `"jest": { "preset": "jest-expo" }`. `tsconfig.json`: `"types": ["jest"]`. El alias `@/` funciona en Jest sin configuración extra.
- 5 archivos en `__tests__/`: **56 pruebas, todas en verde**. Listado y lista de pruebas manuales en **[PRUEBAS.md](PRUEBAS.md)** (nuevo).

### Lint (nuevo)
- `npx expo lint` instaló y configuró `eslint@9` y `eslint-config-expo` y creó `eslint.config.js`. La primera ejecución falla con un mensaje falso de versión; la segunda funciona. Se añadió `.expo/*` a `ignores`.
- Salieron 19 errores en código **anterior** (reglas nuevas del compilador de React). Corregidos:
  - `LoadingScreen`: `useRef(new Animated.Value(0)).current` → `useState(() => new Animated.Value(0))`.
  - `ConfirmDeleteModal`: el efecto que limpiaba el estado se cambió por un ajuste durante el render (patrón de React).
  - `(tabs)/_layout.tsx`: `displayName` en los iconos de la barra.

### Verificación
- `npx.cmd tsc --noEmit` → OK. Las rutas tipadas se regeneran arrancando Expo; se hizo con `expo start --offline` unos segundos.
- `npx.cmd eslint .` → 0 problemas.
- `npx.cmd jest` → 56/56.
- `npx.cmd expo export --platform android --platform ios` (salida en una carpeta temporal) → **iOS 1380 módulos, Android 1382, OK**.
- `npx.cmd expo-doctor` → 20/20.
- **Pendiente: prueba del usuario en dispositivos** siguiendo [PRUEBAS.md §2](PRUEBAS.md). Usar `npx expo start --clear`.

### Siguiente paso
Que el usuario pruebe la navegación en iOS y Android y ajustar lo que no le encaje. Después, empezar con las funcionalidades:
1. **Definir la lista de estadísticas** (Básico / Completo / a la carta y sus dependencias).
2. **Partido en directo**: la pantalla clave, que debe ser rapidísima.

---

## 2026-11-25 — Hoja de ruta de funcionalidades complejas

A petición del usuario se listan las funcionalidades complejas que faltan para tener la v1 al 100 % (núcleo del partido, exportar, datos y seguridad, comercial) más la v2, con tamaño relativo, dependencias y orden recomendado. Guardado en PROYECTO.md §14. Sin cambios de código.

---

## 2026-11-25 — Sesión 3: funcionalidades complejas 1–9 + v2 (14 y 15) y 218 pruebas automáticas

### Petición del usuario
"Deja hechas todas las funcionalidades excepto la 10, 11, 12 y 13, en el orden que quieras."

Durante la sesión añadió: "pasa tú mismo las pruebas unitarias y déjame a mí las menos posibles para hacer manualmente".

Se interpretó que "el resto" incluye también las de la v2 (14 ejercicios y 15 vídeo). Las decisiones de producto que el usuario había dejado para comentar juntos (la lista de estadísticas, entre otras) las tomó Claude por delegación. Están en PROYECTO.md §4.1.3 para validarlas probándolas.

### Orden seguido
1. Catálogo de estadísticas.
2. Modelo de jugadas + BD v3.
3. Motor de cálculo con pruebas.
4. Estado del directo con pruebas.
5. Análisis con pruebas.
6. Pantalla de directo.
7. Resumen, repaso y datos reales.
8. PDF e imagen.
9. Ejercicios y vídeo.
10. Pruebas de BD y de pantallas.

Commits: `0d7f16c` (funcionalidades) y el de cierre de esta entrada.

### Documentación consultada (SDK 58)
keep-awake, print, sharing, captureRef (react-native-view-shot), filesystem (`File.base64()`), webview, video y unit-testing (Jest 30; las pruebas no pueden ir en `src/app/`).

### Librerías nuevas
- **Para la app:** `npx expo install expo-keep-awake expo-print expo-sharing react-native-view-shot react-native-webview expo-video`. Todas vienen en Expo Go. Se añadieron solos los plugins `expo-sharing` y `expo-video` en `app.json`.
- **Solo para pruebas:**
  - `@testing-library/react-native@14` (con `expo install`; movida a mano a `devDependencies`, porque el `--` se pierde en Windows);
  - `sql.js` y `@types/sql.js` (con `npm i -D`).
- `app.json`: el texto del permiso de fotos menciona también el vídeo del partido.

### Base de datos v3 (`src/db/database.ts`)
- `matches`: nuevas columnas `stats_config` (JSON), `current_period`, `clock_remaining_ms`, `clock_started_at`, `finished_at`, `video_url` y `video_offset_ms`.
- `season_players.active`: **dar de baja ya no borra la fila**. Fallo encontrado por las pruebas: se perdía el dorsal.
- Tabla **`events`** (jugada a jugada): `seq` REAL para poder insertar entre dos jugadas, periodo, reloj restante, equipo, jugador (`ON DELETE SET NULL`), dorsal rival, tipo, anotado, posición x/y, extra JSON y **hora real**.
- Tabla **`trainings`**.

### Lógica pura nueva (`src/lib/`)
- `stats/catalog.ts` — estadísticas registrables, plantillas, métricas con sus requisitos, `lostMetrics()` e `isMetricAvailable()`.
- `stats/events.ts` — tipos de jugada, puntos, textos, reloj (`formatClock`, con décimas en el último minuto) y nombres de periodo.
- `stats/engine.ts` — `computeMatch()`:
  - box scores propios, del rival y por dorsal;
  - parciales, rachas, ventajas y cambios de líder;
  - **minutos por tramos entre cambios**, +/- y quintetos;
  - mapa de tiro y faltas de equipo;
  - `computeAdvanced()` (posesiones, ORtg/DRtg/Net, eFG%, TS%, % RO, AST/PER) respetando lo registrado.
- `stats/live.ts` — reloj que sobrevive a cerrar la app, estado del directo, bonus, qué toca al acabar un periodo, cambios, orden de inserción y marcador acumulado.
- `stats/season.ts` — agregados de temporada (jugadores, equipo, racha, quintetos, estadísticas comunes, modo del rival).
- `stats/analysis.ts` — motor de reglas (umbrales en `RULES`), análisis de partido y de temporada, temas a trabajar.
- Otros: `stats/columns.ts` (columnas del box score), `stats/court.ts` (cancha FIBA, triple, zonas), `stats/compare.ts` (comparar temporadas), `stats/resultCard.ts` (datos de la imagen).
- `pdf/html.ts` — plantillas de partido, jugador, temporada y plantilla. `pdf/share.ts` — `expo-print` + `expo-sharing`.
- `training/drills.ts` (28 ejercicios de ejemplo) y `training/planner.ts` (filtrar, recomendar, planificar).
- `video.ts` — reconocer enlaces, offset, segundo de cada jugada y reproductor de YouTube.

### Pantallas nuevas o rehechas
- **Preparar partido:**
  - selector "a la carta" (`components/StatsPicker.tsx`) con aviso de lo que se pierde;
  - "Empezar partido" → `startMatch()` → abre el directo.
- **`partido/directo/[id]`** — el partido en directo (detalle en PROYECTO §4.1.3). Ventanas en `components/live/LiveModals.tsx`: dorsal rival, mapa de tiro, cambios y menú.
- **`partido/[id]`** — resumen con estas pestañas: Resumen (análisis, temas a trabajar, datos del partido, evolución del marcador), Jugadores, Rival, Avanzadas, Quintetos y Tiro. Además: jugada a jugada, imagen, PDF, vídeo, reabrir y borrar.
- **`partido/jugadas/[id]`** — filtros (equipo, tiros, cambios, jugador), corregir, borrar y añadir jugadas olvidadas en su sitio. Si cambia el momento de una jugada, se recoloca.
- **`partido/imagen/[id]`** — tarjeta cuadrada con el color del equipo o fondo oscuro, parciales y anotadores; se comparte como PNG.
- **`partido/video/[id]`** — YouTube, Drive (solo ver) o vídeo del móvil; sincronizar un punto, ajuste fino y lista de jugadas para saltar.
- **Ficha del jugador:** promedios reales, partido a partido, mapa de tiro de la temporada y PDF.
- **Estadísticas:** datos reales en las 4 vistas, promedios/totales, gráfica de diferencia por partido, mapa de tiro del equipo, informe PDF, `comparar-temporadas`, ejercicios recomendados y planificar.
- **Navegación:**
  - Inicio: partido en juego → directo; último partido → resumen; acceso rápido a Entrenamientos.
  - Partidos: en juego → directo; terminado → resumen.
  - Plantilla: PDF de la plantilla.
- **Entrenamientos (v2):** `entrenamientos/` con lista, biblioteca filtrable (jugadores, objetivo, duración, recomendados según el análisis), detalle, planificador (asistencia y objetivos precargados) y entrenamiento guardado.
- Componentes nuevos: `Court`, `stats/StatsViews` (BoxScoreTable, PeriodTable, InsightList, LineupList, ShotChart, LeadChart, BarChart, Block) y `training/DrillCard`.
- `proximamente.tsx` ya no se usa (se puede borrar).
- Siguen con "Próximamente" solo los botones de las funcionalidades 10–13 y Ayuda/Contacto/Valorar.

### Pruebas (218, todas en verde; detalle en PRUEBAS.md)
- **Lógica pura:** engine 27, catalog 14, live 20, season-analysis 20, features 33, y las anteriores (dates 19, seasons 10, text 10, validation 8, matchRules 9).
- **BD real con sql.js** (`db-test`, 21):
  - migraciones (incluida la actualización desde v1 conservando datos);
  - cascadas, plantillas, bajas, temporadas, partidos y jugadas;
  - recálculo del marcador;
  - partido completo → estadísticas.
- **Pantallas reales** con Testing Library y BD real:
  - `screen-live-test` (13): todo el directo pulsando botones;
  - `screen-flows-test` (14): preparar, alta de jugador, resumen + PDF, repaso, estadísticas, plantilla, temporada, entrenamiento, imagen y ficha.
- Errores encontrados y corregidos gracias a las pruebas:
  - **dar de baja perdía el dorsal** (se arregló con `season_players.active`);
  - orden indeterminado de la convocatoria (`getMatchPlayers` ahora ordena por dorsal);
  - en el directo, las sugerencias de asistencia y rebote no tenían nombre accesible.
- Lint (reglas del compilador de React):
  - el marcador acumulado pasó a una función pura;
  - el reloj usa la hora actual dentro de la lógica;
  - el salto de `expo-video` va en una función auxiliar.
  - Los `require()` de los simulacros de Jest están permitidos en `eslint.config.js`.
- Tipos: los de `react-native-webview` no encajan con React 19 (las props salen como `never`), así que se tipa explícitamente en la pantalla de vídeo.

### Verificación
- `tsc` → OK.
- `eslint .` → 0 problemas.
- `jest` → 218/218.
- `expo export --platform android --platform ios` → iOS 1442 módulos, Android 1443, OK.
- `expo-doctor` → 20/20.

### Siguiente paso
1. Que el usuario haga las **9 pruebas manuales** de PRUEBAS.md §3 en iPhone y en Android.
2. Validar con él la lista de estadísticas, los umbrales del análisis y los ejercicios.
3. Pendiente de construir: **10 copia de seguridad real**, **11 bloqueo real**, **12 suscripción real** y **13 publicación**.

---

## 2026-11-25 — Sesión 4: copia de seguridad real (10) y bloqueo real (11)

### Peticiones del usuario
1. Vídeo: que el salto a cada jugada vaya 5–7 s antes.
   - Ya se saltaba 4 s antes (`videoSecondsFor(..., leadIn = 4)` en `src/lib/video.ts`).
   - Se empezó a subir a 6 s, pero el usuario lo paró y decidió **dejarlo en 4 s**. El cambio se deshizo (`git checkout`) y no hay nada modificado.
2. "Cuáles serían las funcionalidades que quedarían": 10 copia, 11 bloqueo, 12 suscripción, 13 publicación, y los detalles pequeños (Ayuda, Contacto, Valorar, textos legales, Gestionar suscripción).
3. **"Hagamos la 10 y la 11 y después ajustamos la app visualmente y hacemos los detalles más finos."**

Las decisiones de diseño de la copia y del bloqueo las tomó Claude (siguiendo la línea de la sesión anterior). Están en **PROYECTO.md §5 y §5.1** para validarlas probándolas.

### Documentación consultada (SDK 58)
document-picker, securestore, local-authentication, filesystem y sharing. Además se comprobó en `node_modules/expo-file-system` que existen `File.text()` y `File.write(contenido, { encoding: 'base64' })`.

Puntos clave:
- Face ID **no** funciona en Expo Go en iOS: necesita development build.
- En Android, el llavero se excluye de la copia automática.
- En iOS, el llavero puede sobrevivir a desinstalar la app.

### Librerías nuevas
- `npx expo install expo-document-picker expo-secure-store expo-local-authentication`. Las tres vienen en Expo Go.
- `app.json`: plugins `expo-secure-store` y `expo-local-authentication`, ambos con `faceIDPermission`: "La app usa Face ID para desbloquearse sin escribir el PIN."

### Problema de fondo encontrado y corregido: rutas de las fotos
- **Problema:** la BD guarda la ruta completa de cada foto (`file:///…/Application/<UUID>/Documents/images/…`). En iPhone esa carpeta cambia al actualizar la app o al restaurar el móvil desde iCloud, así que las fotos habrían "desaparecido".
- **Solución:**
  - `src/lib/imagePaths.ts` (puro): `imageRelPath()` y `resolveStoredImage()`.
  - `src/lib/imageUri.ts`: `imageUri()`, que recalcula la ruta con la carpeta actual.
  - Se usa en `PlayerAvatar`, `TeamBadge`, `deleteImage()` y en el PDF (`imageDataUri`).
- No hace falta migrar la BD.

### 10 · Copia de seguridad
- **`src/lib/backup/format.ts`** (puro):
  - formato `basketstats-backup` v1, tablas en orden de inserción y `DEVICE_SETTINGS` (lo que no viaja: `lock_id`, `last_backup_at`, `backup_snooze_until`, `dev_trial_started_at`);
  - `buildBackup`, `summarize`, `backupFileName`;
  - `parseBackup` (motivos: not_backup, too_new o corrupt) con los textos de `PARSE_ERROR_TEXT`;
  - `backupReminderDays` (15 días; si nunca hubo copia, cuenta desde el primer equipo) y `snoozeUntil` (3 días).
- **`src/db/backup.ts`:**
  - `exportData`: todas las tablas, con las rutas de imagen en relativo;
  - `listStoredImages`;
  - `importData`: una transacción; borra los equipos (cascada) y los ajustes; inserta solo las columnas que existen en esta versión; conserva `lock_id`; la última copia pasa a ser la fecha de la copia;
  - `getBackupStatus`.
- **`src/lib/backup/files.ts`:**
  - `createBackupFile`: JSON en la caché; las fotos que falten se quitan de la copia;
  - `shareBackup`: Compartir; apunta la fecha y reinicia el "Ahora no";
  - `pickBackupFile`: selector de archivos y comprobación;
  - `restoreBackup`: escribe las fotos → importa → borra las fotos que sobran.
- `src/db/database.ts`: `DATABASE_VERSION` ahora se exporta.
- **Pantallas:**
  - `copia-seguridad`: botón grande "Crear copia ahora", última copia (fecha local), restaurar, recordatorio, **guía de la copia automática** para iOS y Android (sustituye el "Próximamente") y guía manual. Las capturas siguen pendientes.
  - `restaurar`: elegir archivo → tarjeta "Copia del dd/mm/aaaa" con equipos y recuentos → "Restaurar estos datos". Si ya hay datos, se escribe RESTAURAR en `ConfirmDeleteModal`. Después: `router.replace('/')`, `clear()` y aviso "Copia restaurada".
  - `components/BackupReminder.tsx` en Inicio, con "Hacer copia" y "Ahora no".

### 11 · Bloqueo
- **`src/lib/lock/logic.ts`** (puro): `PIN_LENGTH`, `LOCK_AFTER_OPTIONS`, `shouldLockOnReturn`, `lockoutMs` (5 fallos → 30 s, 1 min, 5 min, 15 min) y `formatWait`.
- **`src/lib/lock/pause.ts`:** `withLockPaused()` + `isLockPaused()`. La cámara, la galería, Compartir (PDF, imagen, copia), el selector de archivos, el vídeo del móvil y Face ID no bloquean, con 1,5 s de margen. `resetLockPause()` existe solo para las pruebas.
- **`src/lib/lock/store.ts`:**
  - el PIN, como SHA-256 con sal (expo-crypto), en `expo-secure-store`; las opciones y los fallos, también en el llavero;
  - `lock_id` en la BD tiene que coincidir con el del llavero; si no, el bloqueo se desactiva y se limpia el llavero;
  - `biometricSupport`, `deviceHasSecurity` y `authenticate(prompt, deviceCode)`.
- **`src/context/Lock.tsx`** (`LockProvider` en `_layout.tsx`, dentro de `CurrentTeamProvider`):
  - mientras comprueba, tapa la app;
  - si hay PIN, muestra `LockScreen` en un Modal;
  - escucha AppState: al pasar a `background` apunta la hora (salvo pausa) y al volver a `active` decide si bloquear;
  - `useLock()` da `config`, `reload` y `lockNow`.
- **`components/lock/PinPad.tsx`:** el teclado, reutilizado. **`components/lock/LockScreen.tsx`:**
  - escudo del equipo, intentos restantes y espera con cuenta atrás;
  - Face ID/huella que salta sola al aparecer;
  - "¿Has olvidado el PIN?": con el código del móvil se crea un PIN nuevo en la misma pantalla; sin código, borrar todo (BORRAR).
- **Pantallas:**
  - `pin`: modos `crear`, `cambiar` y `desactivar`. El antiguo `desbloquear` de vista previa se quita.
  - `bloqueo`: interruptor real; cambiar PIN; biometría (solo si el móvil la tiene; se confirma antes de activarla); tiempo; "Bloquear ahora"; nota sobre el PIN olvidado.
  - `privacidad`: "Borrar todos los datos" también quita el PIN.

### Pruebas: 267, todas en verde (+49)
- `backup-test.ts` (15), `lock-test.ts` (11) y `screen-security-test.tsx` (23). Detalle en PRUEBAS.md.
- `jest.setup.tsx` simula:
  - expo-secure-store (Map en memoria), expo-local-authentication y expo-document-picker;
  - `digestStringAsync` de expo-crypto;
  - un **sistema de archivos en memoria** (`globalThis.__files`).
- `test-utils/screen.tsx`: `renderScreen` envuelve también con `LockProvider`; se añaden `testFiles()`, `testSecureStore()` y `resetNativeMocks()`.
- Fallos encontrados por el camino: todos eran de las propias pruebas. El código de la app ya estaba bien.
  - Una pausa del bloqueo quedaba de una prueba a la siguiente → se añadió `resetLockPause()`.
  - Algunas simulaciones de Face ID que fallaban seguían activas en las pruebas siguientes → se usa `mockResolvedValueOnce`.
  - Con el PIN creado, la pantalla de bloqueo tapa a la del PIN → las pruebas desbloquean primero.
- El temporizador de la pausa usa `unref()` cuando existe, para que Jest termine sin avisos.

### Verificación
- `tsc` → OK.
- `eslint .` → 0 problemas.
- `jest` → 267/267.
- `expo export --platform android --platform ios` → iOS 1468 módulos, Android 1463, OK.
- `expo-doctor` → 20/20.

### Siguiente paso
1. Que el usuario haga las pruebas manuales **10, 11 y 12** de PRUEBAS.md §3, además de las 9 anteriores.
2. **Ajuste visual de la app y detalles finos** (petición del usuario). Según las reglas del proyecto, se comentan antes con él, pantalla a pantalla y en orden. Entra aquí también:
   - capturas de la guía de copia;
   - Ayuda, Contacto, Valorar;
   - textos legales;
   - borrar `proximamente.tsx`.
3. Después: 12 suscripción real y 13 publicación.

---

## 2026-11-25 — Sesión 5: empieza el ajuste visual (fondo blanco y transición lateral)

### Conversación previa
- El usuario pidió **quitar el PIN o dejarlo como opcional en Ajustes**. Ya era así: está desactivado por defecto y solo se activa en Ajustes → Bloqueo (más un enlace en Privacidad → Datos de menores). No se cambió nada.
- Se acordó empezar el ajuste visual **probando combinaciones**.

### Petición
1. Fondo de la app **blanco** en vez de azul oscuro.
2. Paso de la pantalla de carga a "Elige equipo" con un **movimiento lateral hacia la izquierda, como pasar una foto**: rápido, fluido y ameno.

### Cambios
- `src/theme.ts`: nueva paleta clara y nuevo color `success`. Detalle en PROYECTO.md §4.3.
- Verdes fijos `#4CAF50` → `COLORS.success` en `comparar-temporadas`, `jugador/[id]`, `partido/directo/[id]`, `partido/[id]`, `MatchCard`, `StatsViews` y `Court`.
- Otros ajustes:
  - `_layout.tsx`: `StatusBar` en `dark`;
  - `(tabs)/_layout.tsx`: barra de pestañas con el fondo blanco;
  - `SettingsList`: círculo de los interruptores en blanco;
  - `TeamForm`: borde de las muestras de color oscuro.
- **Transición:**
  - `index.tsx`: sale cuando el balón toca el suelo (`BOUNCE_PERIOD_MS`, mínimo 2 botes) y pasa a `equipos` los parámetros `entrada=carga`, `t`, `logo`, `color` e `initials`.
  - `equipos.tsx`: con `entrada=carga`, una capa con la pantalla de carga sale hacia la izquierda mientras el contenido entra desde la derecha, en 420 ms (`useNativeDriver`). Si se llega desde otro sitio, fundido de 200 ms.
  - `_layout.tsx`: `equipos` pasa a `animation: 'none'`, porque la animación la hace la propia pantalla.
  - `LoadingScreen.tsx`: nueva propiedad `startAtMs` para que el balón continúe su giro sin saltos.
- Por qué se hace en JS: se leyó `react-native-screens/ios/RNSScreenStackAnimator.mm`. En iOS el empuje nativo desplaza la pantalla de atrás solo un 30 % y la oscurece, y `animationDuration` no se aplica a `default` ni a `slide_from_right`.

### Pruebas
- +2 en `screen-flows-test` ("Elige equipo" llegando desde la carga y desde otro sitio). **Total: 269, todas en verde.**
- `tsc` → OK. `eslint .` → 0 problemas.
- La animación y los colores hay que **verlos en el móvil**.

### Siguiente paso
El usuario prueba el fondo blanco y la transición en el móvil (`npx expo start --clear`) y decide si convencen. Después se sigue ajustando pantalla a pantalla.

### Sesión 5 (cont.) — Botón 🎨 para cambiar de diseño durante el desarrollo
- **Petición:** poder cambiar al instante entre las estéticas probadas (ahora: fondo azul o blanco) y entre todas las que se prueben. El usuario preguntó qué gasta menos tokens: pedírselo a Claude o un botón en la app solo durante el desarrollo.
- **Decisión (Claude):** **el botón**. Cuesta una sola vez; después cambiar no gasta tokens y se compara en el propio móvil al momento.
- **Cómo:**
  - `src/design/options.ts`: aspectos combinables `PALETTES` (`oscuro`/`claro`, con el color de la barra de estado) y `LOADING_EXITS` (`fundido`/`lateral`); `DEFAULT_DESIGN = { palette: 'claro', loadingExit: 'lateral' }`; `resolveDesign()`.
  - `src/theme.ts`: con `__DEV__`, lee la elección guardada (`expo-sqlite/kv-store`, `getItemSync('dev_design')`); en producción, siempre `DEFAULT_DESIGN`. Exporta `DESIGN`, `COLORS` y `STATUS_BAR_STYLE`.
  - `src/components/dev/DesignSwitcher.tsx`: botón flotante abajo a la izquierda. Abre una ventana con cada aspecto y sus opciones (marcando cuál es la "elegida"), "Aplicar (la app se reinicia)" (`DevSettings.reload`) y "Volver al diseño elegido".
  - `_layout.tsx`: `StatusBar style={STATUS_BAR_STYLE}` y `<DesignSwitcher />`.
  - `equipos.tsx`: la entrada desde la carga sigue `DESIGN.loadingExit` (`lateral` 420 ms, o `fundido` cruzado 350 ms).
  - `jest.setup.tsx`: simulacro de `expo-sqlite/kv-store`.
- **Pruebas:** +4 (`design-test.ts`). **Total: 273, todas en verde.** `tsc` OK, `eslint` 0 problemas, `expo export` iOS/Android OK.
- **Cómo usarlo:** en el móvil, el botón 🎨 abajo a la izquierda → elegir opciones → Aplicar. La app se reinicia desde la carga, así que se ve también la transición.

### Sesión 5 (cont.) — Estética 3 · Apple
- **Petición:** "probemos otra estética… todo estilo Apple, muy limpio, fluido y cada cosa en su espacio; antes investiga bien en las fuentes oficiales de Apple".
- **Otra conversación en paralelo:** el usuario preguntó si podía abrir otra para un cambio que no es de estética. Se le explicó el riesgo (misma carpeta y rama; BITACORA y PROYECTO compartidos) y las dos opciones: esperar a que esto esté subido o usar un *git worktree*. Lo hará más tarde.
- **Investigación:** dos subagentes leyeron las Human Interface Guidelines oficiales, en la versión JSON de `developer.apple.com/tutorials/data/design/human-interface-guidelines/<página>.json`, porque la web se pinta con JS. Resumen y decisiones en PROYECTO.md §4.3, "Estética 3 · Apple". El usuario aprobó el plan.
- **Código:**
  - `src/design/options.ts`: aspectos nuevos (`appearance`, `accent`, `ui`, `loadingScreen`); `paletteFor(design, esquemaDelMóvil)`; paletas Apple clara/oscura con acento naranja/azul; `PRESETS` (estéticas 1, 2 y 3); `DEFAULT_DESIGN` sigue siendo la 2.
  - `src/theme.ts`: `APPLE_UI`, `SPACING`/`RADIUS` según el diseño, `TYPE` (escala de Apple), `appleStyle()` y **`createStyles()`**; `HEADER_OPTIONS` con flecha de atrás sin texto y del color de acento.
  - **58 archivos** pasan de `StyleSheet.create` a `createStyles`, con un script que también arregla los imports.
  - Componentes con versión Apple: `SettingsList` (filas tipo Ajustes, `RowIcon`, separador tras el icono, interruptor verde), `PrimaryButton`, `SmallButton`, `form` (campos, chips, título de sección), `Notice`, `Screen` (pie sin raya), `TabScreen`, `TeamHeader` y `(tabs)/_layout` (pestañas).
  - `index.tsx`: carga de 2 botes, 1 bote o ninguna. `equipos.tsx`: con "Reducir movimiento", fundido en vez de lateral (`AccessibilityInfo.isReduceMotionEnabled`).
  - `DesignSwitcher`: "Estéticas completas" de un toque, encima de los aspectos sueltos, con notas.
  - `app.json`: `userInterfaceStyle: "automatic"`; `npx expo install expo-system-ui`.
    - **Incidencia:** al editar `app.json` con PowerShell 5.1 se rompieron las tildes y se añadió un BOM. Se restauró con `git checkout` y se rehizo con Python. **No editar JSON con `Set-Content` en este entorno.**
  - `jest.setup.tsx`: con `TEST_DESIGN` el simulacro de kv-store devuelve ese diseño.
- **Verificación:**
  - `tsc` OK; `eslint` 0 problemas;
  - `jest` 276/276 con el diseño por defecto **y también 276/276 con Apple oscuro** (comprobado que se aplicaba: fondo `#000000`, `APPLE_UI` true);
  - `expo export` iOS 1473 / Android 1466 OK; `expo-doctor` 20/20.
- **Siguiente paso:** el usuario prueba "3 · Apple" desde 🎨 (también en modo oscuro y con el acento azul). Después, repaso pantalla a pantalla en orden y detalles finos (alertas informativas, títulos grandes, barra de pestañas de cristal).

### Sesión 5 (cont.) — Rediseño del partido en directo: campo completo siempre abierto
- **Petición del usuario** (estando en el directo):
  - otra disposición, sobre todo en tablet;
  - el mapa del campo siempre abierto, y que la app detecte si el tiro es de 2 o de 3 (los tiros libres, a mano);
  - orden de apuntar: punto → jugador → anotado/fallado → asistencia, o rebote/fuera (y que se cierre solo);
  - tocar otro punto para corregir; quizá un "deshacer punto";
  - campo algo más ancho para el triple de esquina;
  - parqué realista, líneas blancas con contraste, y que se vea claro de quién es cada canasta.
- **Preguntas y respuestas:**
  - campo completo o medio → **completo**;
  - horizontal → **solo tablet**, aunque "si encuentras forma de que en el móvil también sea cómodo, adelante";
  - quitar punto → **✕ si es fácil de tocar; si no, un botón**.
- **Decisiones (Claude):**
  - móvil en vertical con el campo también en vertical (cómodo sin girar);
  - "Quitar punto" como botón de 44 pt en el panel, no en el campo;
  - cambio de canasta automático en el descanso y botón ⇄;
  - **el mapa de tiro pasa a ser siempre activo** (`shot_map` con `core: true`, `CORE_STATS`, incluido en Básico);
  - en "solo marcador", la mitad del rival solo tiene "Anotado" y hay "+1 TL".
- **Documentación consultada:** `expo-screen-orientation` SDK 58. Se usa la vía recomendada para una sola pantalla, `orientation` en `Stack.Screen` (react-native-screens), **sin instalar nada**. Desde iOS 27 el sistema puede no respetar el bloqueo → la pantalla se adapta a la forma real (`width > height`).
- **Código:**
  - `src/lib/stats/fullCourt.ts` (puro): pantalla ↔ campo ↔ media cancha, `WIDEN = 1.1`, `spotFromCourt` (lado y 2/3) y `ourEndInPeriod`.
  - `src/components/live/FullCourt.tsx`:
    - parqué en 4 caminos SVG (rápido);
    - líneas FIBA con sombra; zona pintada por equipo; tableros y aros;
    - en vertical, el mismo dibujo girado 90°;
    - punto y etiqueta "2"/"3" (el 3 en azul) como vistas encima;
    - fila con el nombre de cada equipo, flecha y ⇄.
  - `src/app/partido/directo/[id].tsx`, reescrito:
    - estados `spot`/`shooter`/`prompt`/`actor`/`numberFor`;
    - disposición horizontal (panel lateral de 320–460 px) o vertical (columna de jugadores de 104 px y panel abajo);
    - se mantienen reloj, bocina, periodos, cambios, faltas, bonus, deshacer, menú y finalizar.
  - `LiveModals.tsx`: fuera `ShotMapModal`.
  - `StatsPicker`: usa `CORE_STATS`.
- **Pruebas:**
  - `full-court-test.ts` (7, nuevo);
  - `screen-live-test.tsx` rehecho (17), con el toque en el campo simulado por coordenadas y una prueba en horizontal (`useWindowDimensions` simulado sobre `require('react-native')`; con `import * as` no llegaba a la pantalla);
  - `catalog-test` actualizado (mapa de tiro siempre).
- **Verificación:**
  - **287/287** con el diseño por defecto y **287/287 con Apple oscuro**;
  - `tsc` OK; `eslint` 0 problemas;
  - `expo export` iOS 1475 / Android 1469 OK.
- **A probar en el móvil:** PRUEBAS.md §3 punto 2 (actualizado): precisión del toque, etiqueta 2/3, horizontal en tablet, contraste de las líneas.

### Sesión 5 (cont.) — Estética 4 · Pista (la elegida) y textos sin rastro de IA
- **Petición:** "Está todo perfecto de distribución. Te dejo a ti crear un estilo: moderno y visualmente ameno, sin que nada se vea apretado ni puesto porque sí. Que no parezca hecho por IA: elimina los emoticonos que no sean necesarios y los signos y prácticas que lo delaten".
- **Estilo:** detalle en PROYECTO.md §4.3, "Estética 4 · Pista" y "Estilo de los textos".
  - `options.ts`: paleta `pista` clara y oscura, `ui: 'pista'`, estética 4 y **`DEFAULT_DESIGN` = estética 4**; `paletteFor` también devuelve `dark`.
  - `theme.ts`: `UI`, `PISTA_UI`, `MODERN` (Apple y Pista comparten lo básico), `IS_DARK`, `tint()`, `CARD_SHADOW`, `pistaStyle()` (escala propia, sin mayúsculas espaciadas, tarjetas con sombra) e `isCard()`, compartido con Apple.
  - Componentes:
    - `PrimaryButton` y `SmallButton` con `icon`;
    - `Notice` con fondo teñido;
    - `SettingsList` con círculo teñido y la sombra en una capa aparte (en iOS, `overflow: hidden` quitaría la sombra);
    - `TeamHeader`, `(tabs)/_layout`, `form`, `Screen` y `TabScreen` usan `MODERN`.
- **Textos:**
  - unos 40 emojis fuera (botones, menú del directo, bienvenida, empezar, suscripción, vídeo, jugadores, copia, 🎨 → icono);
  - flechas y exclamaciones fuera; listas con comas;
  - avisos de desarrollo fuera; leyenda del mapa de tiro dibujada.
  - `proximamente.tsx` y `ComingSoon.tsx` borrados (sin uso).
- **Pruebas:**
  - +3 en `design-test` (10);
  - textos de botones actualizados en `screen-live`, `screen-flows` y `screen-security` ("TL ✓" → etiqueta accesible "Tiro libre anotado").
  - **Total 290: todas en verde con Pista clara, Pista oscura y la original.**
- **Verificación:** `tsc` OK; `eslint` 0 problemas; `expo export` iOS 1474 / Android 1468 OK.
- **Siguiente paso:** el usuario lo ve en el móvil (`npx expo start --clear`; si antes eligió otra estética con 🎨, pulsar "4 · Pista" o "Volver al diseño elegido"). Ajustes finos pantalla a pantalla.

### Sesión 5 (cont.) — Diseño DEFINITIVO elegido y limpieza de las demás estéticas
- **Decisión del usuario:** colores Apple, apariencia clara, acento naranja baloncesto, letra y formas Apple, carga de 0,9 s y paso lateral. "Deja la app así y elimina el resto, no nos hace falta".
- **Hecho:**
  - `src/theme.ts` reescrito con el diseño fijo: `COLORS` Apple claro + naranja `#D9661F`, `SPACING`/`RADIUS` de Apple, `TYPE`, `appleStyle()`/`createStyles()` y `HEADER_OPTIONS` con flecha sin texto. Fuera `DESIGN`, `APPLE_UI`, `MODERN`, `PISTA_UI`, `IS_DARK`, `tint` y `CARD_SHADOW`.
  - **Borrados** `src/design/options.ts`, `src/components/dev/DesignSwitcher.tsx` (botón 🎨) y `__tests__/design-test.ts`; quitado el simulacro de `expo-sqlite/kv-store` y `TEST_DESIGN`.
  - Componentes solo con la versión Apple: `SettingsList` (reescrito), `PrimaryButton`, `SmallButton`, `Notice`, `form`, `Screen`, `TabScreen`, `TeamHeader` y `(tabs)/_layout`.
  - `index.tsx`: carga de un bote (0,9 s), sin opciones. `equipos.tsx`: lateral siempre (fundido con "Reducir movimiento").
  - `app.json`: `userInterfaceStyle` vuelve a `"light"`. Se mantiene `expo-system-ui`, que hace falta en Android para el modo claro.
  - Se conserva todo lo de "Estilo de los textos" (sin emojis, flechas, exclamaciones…).
- **Pruebas:** `theme-test.ts` (3) sustituye a `design-test`. **283, todas en verde.**
- **Verificación:** `tsc` OK; `eslint` 0 problemas; `expo export` iOS 1441 / Android 1464 OK; `expo-doctor` 20/20.
- **Siguiente paso:** el que proponga el usuario.

### Sesión 5 (cont.) — Qué falta, gráficas animadas y calentamientos con material
- **Petición del usuario:**
  - revisar la app y decir qué falta, además del pago y la publicación;
  - apuntar para el final un **logo y un nombre**, y ponerlos donde convenga (imagen para redes, PDF);
  - **gráficos básicos pero visuales** en los PDF y en los partidos; si son circulares, con animación "como de que se forma el círculo";
  - **más calentamientos, más "reales"**, investigando en fuentes muy reputadas, y una sección de **material** (conos, fitball, picas…).
- **Revisión de lo que falta:** apuntada en PROYECTO.md §14 ("Para el final" y "Qué falta"). En el código solo quedan 7 botones con `soon()`:
  - Ayuda, Contacto y Valorar (Ajustes);
  - Política de privacidad y Condiciones (Privacidad y Suscripción);
  - Restaurar compras y Gestionar suscripción.
- **Investigación de calentamientos** (detalle en PROYECTO.md §4.1.4):
  - SHRED Basketball (Universidad de Calgary): web y hoja oficial en PDF;
  - Basket-Up (Valencia Basket y Universitat de València, artículo de *Applied Sciences* 2024): tabla del protocolo;
  - FIFA 11+;
  - artículo de prevención de la FBCV: estructura del calentamiento y uso de fitball y discos;
  - planes de entrenamiento de Jr. NBA;
  - revisión de Berdejo-del-Fresno (2011) sobre estiramientos dinámicos.
  - Los PDF se leyeron con `pypdf` (la herramienta web no extraía su texto). Los PDF del calentamiento de Jr. NBA no se pudieron descargar (tiempo agotado).
- **Calentamientos y material:**
  - `src/lib/training/equipment.ts` (puro): 10 tipos de material, balones (`none` / `few` / `pair` / `each`), `canDoWithKit`, `parseKit` (si no hay nada, todo el material) y `kitSummary`.
  - `src/lib/training/warmups.ts`: **23 calentamientos nuevos**, de prevención o con balón, con niveles, claves y fuente.
  - `drills.ts`: tipo `Drill` con `equipment`, `balls`, `block` y `source`; `DRILLS = BASE_DRILLS + WARMUP_DRILLS` (50 ejercicios); material y balones puestos en los ejercicios que ya había.
  - `planner.ts`:
    - filtra por material (`kit`) y fase;
    - calentamiento = un bloque de prevención y otro con balón (otro más con 105 min o más);
    - `seed` + `seededShuffle` (mulberry32) para "Otra propuesta".
  - `db/trainings.ts`: `getKit` / `saveKit` (ajuste `training_kit:<equipo>`).
  - `components/training/KitPicker.tsx`: "Material disponible", plegable con resumen, más `useKit`.
  - Pantallas:
    - biblioteca: filtros de fase y material;
    - planificador: material y "Otra propuesta" (antes "Volver a proponer", que daba siempre lo mismo);
    - tarjeta y detalle: material, balones y fuente.
- **Gráficas:**
  - Se cargó la guía de visualización de datos. Se usó su validador de paletas:
    - el gris del rival falla (se lee como gris), así que se usa azul `#257DE0`;
    - naranja, azul y verde azulado `#00A383` pasan con todos los pares.
  - `lib/stats/charts.ts` (puro): `shootingMeters`, `pointsSplit`, `compareRows`, `topScorers`, `ringLength`, `ringOffset` y `CHART_COLORS`.
  - `components/charts/Charts.tsx`:
    - `ShootingRings`: anillos con `Animated` sobre el `Circle` de react-native-svg y `strokeDashoffset`, en escalera de 120 ms;
    - `PointsSplitBar`, `CompareBars` y `RankedBars`: crecen al aparecer;
    - `useGrow`: sin animación con "Reducir movimiento".
  - `partido/[id].tsx`: en Resumen, bloques "Porcentajes de tiro", "De dónde salen los puntos", "Comparativa con <rival>" y "Anotadores".
  - `lib/pdf/charts.ts`: las mismas gráficas en SVG/HTML para los PDF, más evolución del marcador y columnas por partido. En `html.ts` van en partido, ficha y temporada; se añadió `print-color-adjust: exact`. `share.ts` pasa `scoreFlow`.
  - Se revisó el aspecto del PDF de partido y de temporada con capturas de Edge sin ventana. Se agrandaron los textos de las columnas.
- **Pruebas:** `charts-test.ts` (9, nuevo); `features-test` +7 (calentamientos y material); `screen-flows-test` +1 (planificador con material) y el resumen comprueba las gráficas. **300, todas en verde.**
- **Verificación:** `tsc` OK; `eslint` 0 problemas (se cambió `useRef(...).current` por `useState` en la animación); `expo export` iOS 1437 / Android 1470 OK.
- **Siguiente paso:** el usuario prueba las gráficas y los entrenamientos (PRUEBAS.md §3, 13 y 14) y decide lo siguiente (lista "Qué falta" en PROYECTO.md §14).

### Sesión 5 (cont.) — Ayuda, contacto, valorar, textos legales, pestañas de cristal, títulos grandes e imagen de derrota
- **Petición del usuario:**
  - dejar hechos Ayuda y preguntas frecuentes, Contactar y Valorar;
  - la **política de privacidad y las condiciones de uso**, "muy concienzudo", con fuentes legales y oficiales;
  - los detalles finos: **títulos grandes** y **barra de pestañas de cristal de iOS 26**;
  - en la imagen para redes, "¡VICTORIA!" se queda, pero la derrota con **colores neutros, nada de rojo**;
  - **un jugador destacado por valoración de cada equipo** (solo el nuestro si el rival no va jugador a jugador).
- **Investigación** (resumen en PROYECTO.md §7):
  - textos oficiales del RGPD (EUR-Lex) y de la LOPDGDD, LSSI, TRLGDCU, LO 1/1982 y LO 1/1996 (BOE);
  - Apple: guías 3.1.2 y 5.1.1, App Privacy Details, EULA estándar y términos mínimos de un EULA propio;
  - Google Play: Datos de usuario, Seguridad de los datos y Suscripciones;
  - YouTube API Services: obligaciones de privacidad y de aceptar sus condiciones; Required Minimum Functionality;
  - AEPD: criterios sobre clubes y fotos de menores;
  - Reglamento UE 2024/3228: fin de la plataforma ODR;
  - documentación de Expo SDK 58: native tabs, títulos grandes y store review.
- **Textos legales:**
  - `src/lib/legal/owner.ts`: datos del titular **vacíos** (los rellena el usuario), `ownerField` y `missingOwnerFields`;
  - `src/lib/legal/documents.ts`: `privacyPolicy`, `termsOfUse` y `legalToMarkdown`;
  - pantalla `src/app/legal/[doc].tsx`;
  - enlaces desde Privacidad, Suscripción ("Condiciones de uso" y "Política de privacidad"), Ayuda y "¿Cómo quieres empezar?" ("Al continuar aceptas…");
  - aviso de YouTube y Drive en el vídeo.
- **Ayuda:**
  - `src/lib/help/faq.ts`: 30 preguntas en 8 grupos, con las etiquetas reales de la app comprobadas, y `searchFaq`;
  - `src/app/ayuda.tsx`: buscador, preguntas desplegables, "Escríbenos" y documentos.
- **Contactar y valorar** (`src/lib/support.ts`):
  - `contactMailto` (asunto, y versión de la app y del sistema al final) y `contactUs`;
  - `reviewUrl` (App Store con `action=write-review`, que es lo que recomienda Apple para un botón; Google Play) y `rateApp`;
  - `openLink` con el bloqueo en pausa.
  - No se instaló `expo-store-review`: su `requestReview()` no debe llamarse desde un botón, y para el enlace basta con `app.json`.
- **Pestañas nativas:**
  - `(tabs)/_layout.tsx` con `NativeTabs` de `expo-router/native-tabs`: cristal líquido en iOS 26, símbolos SF, y Material en Android;
  - instalado `expo-symbols` (`npx expo install`), que hace falta para los iconos `md` de Android.
- **Títulos grandes:**
  - `TeamHeader` reescrito: título de 34 pt, equipo y temporada debajo, y el escudo a la derecha con un indicador de cambiar;
  - `TabScreen` recibe `title`, y su ScrollView lleva `contentInsetAdjustmentBehavior="automatic"` para no quedar debajo de la barra de cristal.
- **Imagen del resultado:**
  - `resultCard.ts`: `outcome`, `standouts`, `cardStyleOptions`, `defaultCardStyle` y `cardPalette`. En una derrota, gris `#F2F2F7` o `#2C2C2E` e iniciales en gris.
  - Pantalla reescrita:
    - selector "Estilo";
    - interruptor "Jugador destacado";
    - los anotadores en una línea, para que quepa todo.
- **Jugador destacado** también en el resumen del partido y en su PDF.
- **Pruebas:**
  - `legal-test.ts` (15, nuevo). La prueba del destacado comprueba que manda la valoración y no los puntos: en el primer intento me equivoqué yo en la cuenta y la función acertó;
  - `screen-flows-test` +4: imagen de derrota; Ajustes lleva a Ayuda, y contactar y valorar avisan; buscador; textos legales.
  - **319, todas en verde.**
- **Verificación:** `tsc` OK; `eslint` 0 problemas; `expo export` iOS 1494 / Android 1496 OK; `expo-doctor` 20/20.
- **Siguiente paso:**
  - el usuario rellena los datos del titular en `src/lib/legal/owner.ts`;
  - prueba en el móvil (PRUEBAS.md §3, 15 a 17);
  - después: pago real (12) y publicación (13).

### Sesión 5 (cont.) — Directo: salto inicial, tiempo muerto con pausa y faltas técnica y antideportiva
- **Petición del usuario:**
  - "para no estar tan pendiente del tiempo", al empezar el partido indicar quién gana el salto inicial y que al marcarlo empiece el reloj;
  - al marcar un tiempo muerto, aviso "Partido pausado" con "Reanudar" sobre un fondo translúcido: el partido se ve, pero no se toca hasta reanudar;
  - mantener el botón de parar/reanudar el reloj (tiros libres…);
  - añadir falta técnica y antideportiva.
- **Lógica** (`lib/stats/events.ts` y `live.ts`, puras):
  - nuevo evento de control `jump_ball`; `FoulKind`, `foulKind` e `isBenchFoul` (el tipo de falta va en `extra`); `eventLabel` acepta `extra`;
  - `LiveState` con `jumpBall` y `playerSpecialFouls`; la técnica al banquillo no suma faltas de equipo;
  - `playerOut`: 5 faltas = `fouls`; 2 técnicas, 2 antideportivas o una de cada = `disqualified` (reglas FIBA);
  - `needsJumpBall` (primer periodo, reloj sin tocar y sin jugadas) y `pendingTimeout` (la última jugada es un tiempo muerto y el reloj está parado);
  - `engine.ts` ignora `jump_ball`.
- **Pantalla del directo:**
  - capa `Overlay`: fondo `rgba(0,0,0,0.4)`, tarjeta centrada, bloquea los toques y lleva `accessibilityViewIsModal`. La usan el salto inicial (`jumpBall`) y la pausa (`timeout`, `resume` y `cancelTimeout`);
  - botón **"T. muerto"** en la barra de abajo (además del menú);
  - acciones "Técnica" y "Antidep."; "Técnica al banquillo de …" en el menú;
  - el jugador muestra ELIM o DESC;
  - deshacer no quita el salto.
- **Otras pantallas:**
  - Jugada a jugada: el salto se puede borrar (como un cambio o un fin de periodo);
  - Vídeo: el punto de sincronización por defecto es el salto inicial;
  - Ayuda: dos preguntas nuevas (cómo empieza el reloj y el tiempo muerto) y la de faltas ampliada.
- **Pruebas:**
  - `live-test` +4;
  - `screen-live-test` +6. Las antiguas abren el partido con el salto ya apuntado: la ventana del salto oculta lo de debajo también para las pruebas, igual que para el usuario.
  - **329, todas en verde.**
- **Verificación:** `tsc` OK; `eslint` 0 problemas; `expo export` iOS 1494 / Android 1485 OK.
- **Siguiente paso:** el usuario lo prueba en un partido (PRUEBAS.md §3, 18).

### 2026-12-11 — Comparar con una referencia y puntos débiles (idea del reel 55)
- **Qué y por qué:** el usuario aprobó el 2026-12-11 aplicar las ideas de reels apuntadas en PROYECTO.md §15 (reel 55 de `Proyectos/_inspiracion`: un entrenador con IA que comparaba a cada jugador con una referencia y encontraba sus puntos débiles). Claude decidió el detalle siguiendo la propuesta ya escrita, adaptado a todo local; queda a validar probándolo. Decisión completa en PROYECTO.md §15.
- **Lógica pura** (`src/lib/stats/reference.ts`):
  - `compareWithReference(jugador, referencia, porZonas)`: porcentaje del jugador y de la referencia, diferencia en puntos y nivel (`arriba`, `abajo`, `igual`, `pocos`) en las 4 zonas del mapa de tiro (o de 2 y triples si no hay mapa) y en tiros libres.
  - `REFERENCE_RULES`: 5 intentos del jugador, 10 de la referencia, 5 puntos de diferencia, 3 frases.
  - `weakPoints()`: frases de lo que más se aleja por debajo (empates: más intentos y luego el orden de la cancha). `weakPointsEmpty()` explica por qué no hay frases. `referenceOf()` ("del equipo", "de la temporada 2025-26"), `formatDiff()` ("+6", "−14", "=") y `previousSeason()`.
- **Interfaz:**
  - `src/components/stats/StatsViews.tsx`: `ReferenceGrid`, mapa de calor por zonas (fondo verde o rojo suave, icono de flecha y diferencia escrita; "pocos tiros" en gris). Verde y rojo solo para "por encima / por debajo", como manda `_comun/ESTILO.md`.
  - `src/app/jugador/[id].tsx`: carga también los partidos de la temporada del equipo (`loadPlayedMatches` + `aggregateTeam`) y los del jugador en la temporada anterior; bloque "Comparado con" (con los botones "Media del equipo" / "Temporada X" solo si hay temporada anterior) y "Puntos débiles" (reutiliza `InsightList`).
  - `src/lib/pdf/html.ts`: la ficha en PDF añade "Comparado con la media …" (zonas con la diferencia en color y escrita) y "Puntos débiles".
- **Pruebas nuevas (11):** `__tests__/reference-test.ts` (10) y `screen-flows-test.tsx` (+1: bloque en la ficha con pocos tiros, sin elegir referencia y en el PDF).
- **Verificación:** `jest` → **340 en verde**. `tsc` OK; `expo lint` 0 problemas; `expo export` iOS 3,8 MB / Android 3,9 MB OK.
- **No hecho (a proponer al probarlo):** referencia escrita por el entrenador (media de la liga) y puntos débiles en el repaso del partido y en el análisis de temporada.
- **Siguiente paso:** el usuario lo prueba con varios partidos (PRUEBAS.md §3, 19). Sigue pendiente el punto 18.
