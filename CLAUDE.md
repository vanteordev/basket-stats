# Basket Stats — instrucciones para Claude

App de estadística avanzada de baloncesto para entrenadores (Expo / React Native, todo en local). Se conversa con el usuario **en español**.

## Antes de hacer nada en una conversación nueva
1. Lee [docs/PROYECTO.md](docs/PROYECTO.md): todas las decisiones de producto, alcance, tecnología y entorno.
2. Lee [docs/BITACORA.md](docs/BITACORA.md): qué se ha hecho, en qué estado está y cuál es el siguiente paso.

## Reglas de trabajo (pedidas por el usuario)
- **Registrar todo muy detalladamente** en `docs/BITACORA.md` (qué, por qué, archivos, comandos, verificación, siguiente paso) para poder retomar el proyecto desde una conversación nueva. Si cambia una decisión de producto, actualizar también `docs/PROYECTO.md`.
- **Las pantallas se diseñan y programan en el orden en que aparecen al usuario**, comentándolas antes con él.
- **Todo local**: nada de servicios de pago, backends, APIs ni IA externos salvo que el usuario lo cambie.
- **Git:** commit + push al repo privado de GitHub al terminar cada pantalla o fase (mensajes en español). La autoría usa el email `noreply` de GitHub, nunca el email personal.
- Entorno Windows: en las herramientas de Claude, refrescar el PATH y usar `npx.cmd` (ver PROYECTO.md §11).

## Reglas técnicas de Expo
@AGENTS.md
