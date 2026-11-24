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
