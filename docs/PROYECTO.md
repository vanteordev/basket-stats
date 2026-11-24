# Basket Stats — Documento de proyecto

> **Documento vivo.** Recoge TODAS las decisiones tomadas sobre la app. Cualquier conversación nueva debe leer este archivo y [BITACORA.md](BITACORA.md) antes de hacer nada.
> Nombre "basket-stats" provisional (el nombre comercial está pendiente de decidir).
> Última actualización: 2026-11-24.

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
3. **Elegir cómo empezar** — *"Crear mi equipo"* o *"Restaurar una copia de seguridad"* (imprescindible para cambio de móvil). ✅ Hecha (los dos botones llevan a una pantalla provisional "Próximamente").
4. **Crear equipo** + confirmación "¡Equipo creado!" (Añadir jugadores / Más tarde). ✅ Hecha. Permisos de cámara y galería.
5. **Elegir equipo** ✅ — lista de equipos (tarjeta con escudo, nombre, categoría · temporada, "Último usado"), tocar = abrir; ✏️ = editar; botón fijo **"＋ Añadir equipo"**. En tablet, 2 columnas.
6. **Editar equipo** ✅ — mismo formulario (sin temporada) + "Zona peligrosa" → **Borrar equipo** con **confirmación segura: escribir el nombre del equipo** (no distingue mayúsculas ni tildes). Borra también todo lo que cuelga del equipo y su escudo.
7. **Pestañas del equipo** ✅ (barra inferior): **Inicio · Plantilla · Partidos · Estadísticas · Ajustes**. Cabecera común con escudo, nombre, categoría · temporada y botón **"Cambiar"** (vuelve a elegir equipo).
   - **Inicio:** botón grande "Nuevo partido" (→ próximamente), tarjeta "Último partido" (vacía), accesos rápidos a las otras pestañas.
   - **Ajustes:** Editar este equipo, Cambiar/añadir/editar equipos (funcionan); Copia de seguridad, Bloqueo, Suscripción, Privacidad (próximamente).
   - Plantilla, Partidos, Estadísticas: "en construcción".

**Arranque de la app (decidido):** la bienvenida y "¿Cómo quieres empezar?" **solo aparecen mientras no hay ningún equipo**. Con equipos: carga (con el escudo del último usado) → **Elegir equipo** (siempre, decisión del usuario 2026-11-24) → pestañas de ese equipo. Si se borran todos los equipos, se vuelve a "¿Cómo quieres empezar?".

**Navegación (pila):** `[Elegir equipo] → [Pestañas]`; "atrás"/"Cambiar" desde las pestañas vuelve a Elegir equipo. Tras crear un equipo, "Más tarde" (o el "atrás" físico de Android) deja la pila así: `[Elegir equipo] → [Inicio del equipo nuevo]`.

**Mapa de pantallas pendientes (orden previsto):** Plantilla + alta/edición de jugador → Ficha de jugador → Nuevo partido/preparación → **(antes: definir la lista de estadísticas)** → Partido en directo → Fin de partido/análisis → Repaso del partido → Lista de partidos → Estadísticas de temporada → PDF del jugador → Ajustes (copia de seguridad, bloqueo, suscripción, privacidad) → Pantalla de suscripción (al final del MVP; necesita development build) → Imagen del resultado para redes. v2: entrenamientos/ejercicios y vídeo.

### 4.1 Equipos y temporadas (decidido 2026-11-24)

- **Un usuario puede llevar varios equipos** con una sola suscripción (p. ej. infantil y junior del mismo club).
- Cada equipo persiste entre años y tiene **temporadas** dentro (2026/27, 2027/28…). Al empezar una temporada nueva se ofrece **copiar la plantilla** de la anterior (marcar quién sigue). Las estadísticas van por temporada; el historial del jugador se acumula.
- **Datos del equipo:** obligatorios solo **nombre** y **categoría** (**Infantil, Cadete, Junior, Sénior, Otra** → con "Otra" se escribe el nombre) y la temporada (autorrellenada). Opcionales: **escudo** (cámara o galería, recortado, **siempre redondo**), género (masculino/femenino/mixto), temporada (autorrellenada, p. ej. 2026/27), competición/liga (texto libre), club, entrenador y ayudantes (salen en los PDF), **color principal**.
- **Color principal**: paleta de 12 colores de equipación (no selector libre). Sin escudo propio, se dibuja uno genérico con las **iniciales** del equipo sobre su color.
- **Color principal + escudo personalizan la app** (botones, cabeceras, pantalla de carga, PDF). Hoy ya se usan en la pantalla de carga y en el escudo; el resto, en el rediseño.
- **Imágenes** (escudo y fotos): recorte cuadrado (iOS siempre cuadrado; Android forzado 1:1), reducidas a **512 px** y JPEG 70 %, guardadas en la carpeta de documentos de la app (`images/logos`, `images/players`).
- **Permisos:** la **galería no necesita permiso** en iOS ni Android (selector del sistema); la **cámara sí** (se pide la primera vez; si se deniega se muestra aviso con botón "Abrir ajustes"). Micrófono bloqueado. Textos de permiso en español en `app.json`.
- Tras guardar el equipo: *"¿Añadir jugadores ahora?"* (alta rápida). La ficha completa del jugador es una pantalla aparte que se diseña después.

### 4.2 Enfoque MVP (decidido 2026-11-24)

**Todo el aspecto visual actual es PROVISIONAL.** Primero se construye un **producto mínimo viable** con todas las pantallas y funcionalidades; cuando esté completo se rediseñarán estilos, colores, animaciones y disposiciones. Por eso: priorizar funcionalidad y estructura sobre pulido visual, y centralizar colores/medidas en `src/theme.ts` para poder cambiarlos fácilmente.

Después (orden propuesto, a confirmar a medida que avancemos): preparación del partido (convocatoria, quinteto inicial, modo de registro del rival, vídeo) → **partido en directo** → repaso y análisis post partido → ficha de jugador y PDF → equipo y temporada → entrenamientos y ejercicios → ajustes, copia de seguridad y suscripción.

---

## 5. Copia de seguridad (3 capas)

1. **Automática del sistema:** iOS incluye los datos de la app en la copia de iCloud; Android en la Auto Backup de Google (**límite ~25 MB** → **comprimir las fotos** de jugadores).
2. **Manual a archivo:** botón **"Crear copia"** → genera **un único archivo** con todo (datos + fotos) → menú **Compartir** → el usuario lo guarda en Google Drive, iCloud Drive, email, WhatsApp a sí mismo… Botón **"Restaurar copia"** para importarlo.
3. **Recordatorio:** *"Hace 15 días que no haces copia"*.

**Requisito:** todo explicado **paso a paso dentro de la app, con capturas**, para un usuario con conocimientos informáticos básicos.

---

## 6. Vídeo (v2)

- **No se guarda el vídeo dentro de la app**: se **enlaza** (Google Drive o YouTube; también se valorará archivo de la galería). **Reproducirlo dentro de la propia app** si es posible.
- Durante el partido **cada evento se guarda con la hora real (reloj del dispositivo)**, además del tiempo de juego. → **Diseñar la toma de datos desde v1 guardando este timestamp.**
- El usuario **sincroniza un único punto** (p. ej. el salto inicial) y la app calcula el resto → tocar un evento ("triple de Juan, 3er cuarto") salta a ese momento del vídeo.

---

## 7. RGPD / privacidad

- Se tratará **casi al final**, pero hay que tenerlo en cuenta durante el diseño.
- Hay datos de **menores** (fotos, datos físicos). Ser 100% local facilita mucho (el desarrollador no trata datos), pero hará falta **política de privacidad** y rellenar las **etiquetas de privacidad** de las tiendas.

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
| Navegación | **Expo Router** (rutas en `src/app/`, cada archivo es una pantalla; `package.json` → `"main": "expo-router/entry"`). Alias de imports `@/` → `src/`. |
| Estilos | Provisionales, centralizados en `src/theme.ts` (colores, espaciados, radios, ancho máximo en tablet). |
| Base de datos local | **SQLite** (`expo-sqlite`), archivo `basketstats.db`. `SQLiteProvider` en `_layout.tsx` + migraciones con `PRAGMA user_version` en `src/db/database.ts`. IDs UUID (`expo-crypto`). Tablas: `teams`, `seasons`, `settings`. |
| Imágenes | `expo-image-picker` (cámara/galería), `expo-image-manipulator` (reducir/comprimir), `expo-file-system` (guardar en documentos). Lógica en `src/lib/images.ts`. |
| Plataformas | **iOS y Android (móvil y tablet) por igual.** Cada cambio se empaqueta para ambos (`expo export --platform android --platform ios`). La **vista web** ya **no** sirve para probar pantallas con base de datos (SQLite en web requiere configuración extra que no compensa): se prueba en los dispositivos. |
| PDF / compartir | `expo-print` + `expo-sharing` — previsto. |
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
├─ src/
│  ├─ app/                 ← pantallas (Expo Router: cada archivo = una ruta)
│  │  ├─ _layout.tsx       ← raíz: SQLiteProvider + CurrentTeamProvider + Stack
│  │  ├─ index.tsx         ← 1. Carga (2 s mín.) → /equipos si hay equipos, si no /bienvenida
│  │  ├─ bienvenida.tsx    ← 2. Diapositivas de bienvenida (solo primer uso)
│  │  ├─ empezar.tsx       ← 3. Crear equipo / Restaurar copia (solo primer uso)
│  │  ├─ equipos.tsx       ← Elegir equipo (+ añadir, ✏️ editar)
│  │  ├─ equipo/
│  │  │  ├─ nuevo.tsx      ← 4. Crear equipo (usa TeamForm)
│  │  │  ├─ creado.tsx     ← confirmación: Añadir jugadores / Más tarde
│  │  │  └─ editar/[id].tsx← Editar equipo + borrar con confirmación segura
│  │  ├─ (tabs)/           ← pestañas del equipo elegido (el grupo no aparece en la URL)
│  │  │  ├─ _layout.tsx    ← barra de pestañas (Ionicons); sin equipo → Redirect a /equipos
│  │  │  ├─ inicio.tsx     ← Nuevo partido, último partido, accesos rápidos
│  │  │  ├─ plantilla.tsx  ← (en construcción)
│  │  │  ├─ partidos.tsx   ← (en construcción)
│  │  │  ├─ estadisticas.tsx ← (en construcción)
│  │  │  └─ ajustes.tsx    ← opciones de equipo (funcionan) + resto próximamente
│  │  └─ proximamente.tsx  ← provisional para funciones aún no hechas (param `titulo`)
│  ├─ components/          ← piezas reutilizables (no son rutas)
│  │  ├─ LoadingScreen.tsx ← balón que bota + escudo + "Cargando..."
│  │  ├─ TeamBadge.tsx     ← escudo redondo (imagen o genérico con iniciales y color) + teamInitials()
│  │  ├─ TeamForm.tsx      ← formulario de equipo compartido (crear / editar)
│  │  ├─ TeamHeader.tsx    ← cabecera del equipo actual + botón Cambiar + goToTeamSelection()
│  │  ├─ TabScreen.tsx     ← contenedor común de pestañas (zona segura + TeamHeader + scroll)
│  │  ├─ ConfirmDeleteModal.tsx ← confirmación escribiendo un texto (borrados irreversibles)
│  │  ├─ ComingSoon.tsx    ← bloque "en construcción"
│  │  ├─ PrimaryButton.tsx ← botón grande (primario / secundario)
│  │  ├─ SmallButton.tsx   ← botón pequeño (normal / peligro)
│  │  └─ form.tsx          ← Field, TextField, ChipGroup, SectionTitle
│  ├─ context/
│  │  └─ CurrentTeam.tsx   ← equipo y temporada actuales compartidos por toda la app (useCurrentTeam)
│  ├─ db/
│  │  ├─ database.ts       ← nombre de la BD + migraciones
│  │  └─ teams.ts          ← equipos (crear, listar, editar, borrar), temporadas, ajustes
│  ├─ lib/
│  │  ├─ images.ts         ← elegir/recortar/comprimir/guardar imágenes, abrir ajustes
│  │  └─ colors.ts         ← paleta de colores de equipo + color de texto legible
│  └─ theme.ts             ← colores, medidas y cabecera común (provisional)
├─ docs/                   ← PROYECTO.md (decisiones) y BITACORA.md (registro)
├─ assets/                 ← iconos de la app
├─ app.json, package.json, tsconfig.json
└─ CLAUDE.md, AGENTS.md    ← instrucciones para Claude
```

---

## 13. Decisiones pendientes

- Nombre comercial de la app.
- Lista detallada de estadísticas a registrar y calcular.
- Precio de la suscripción mensual.
- Diseño detallado de cada pantalla (se irá haciendo en orden de aparición).
- Contenido de la biblioteca de ejercicios.
- Política de privacidad / RGPD (al final).
