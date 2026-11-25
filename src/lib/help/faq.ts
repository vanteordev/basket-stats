/**
 * Ayuda y preguntas frecuentes (Ajustes, Ayuda). Contenido puro → __tests__/legal-test.ts.
 * Las respuestas describen la app tal como es: si cambia una pantalla, revisar aquí.
 */
import { normalizeForCompare } from '@/lib/text';

export type Faq = { q: string; a: string };
export type FaqGroup = { title: string; items: Faq[] };

export const FAQ: readonly FaqGroup[] = [
  {
    title: 'Primeros pasos',
    items: [
      { q: '¿Necesito cuenta o conexión a internet?', a: 'No. La app no tiene cuentas y funciona sin conexión. Todo se guarda en tu dispositivo. Solo hace falta internet para ver vídeos de YouTube o de Google Drive y para comprar la suscripción.' },
      { q: '¿Puedo llevar varios equipos?', a: 'Sí, con la misma suscripción. Al abrir la app eliges el equipo; para cambiar, toca el escudo de arriba a la derecha en cualquier pestaña o ve a Ajustes, "Cambiar, añadir o editar equipos".' },
      { q: '¿Cómo empiezo una temporada nueva?', a: 'En Ajustes, Temporadas, crea la nueva. La app te propone copiar la plantilla de la anterior: marca quién sigue y cada uno conserva su dorsal. Las estadísticas van por temporada y la ficha de cada jugador guarda su historial.' },
      { q: '¿Cómo quito a un jugador sin perder sus estadísticas?', a: 'Abre su ficha, "Editar" y "Dar de baja". Sale de la plantilla de esta temporada pero se conserva todo. Aparece en "Otros jugadores del equipo", con el botón "Recuperar". "Borrar" sí elimina su ficha y sus estadísticas de todas las temporadas.' },
    ],
  },
  {
    title: 'Partido en directo',
    items: [
      { q: '¿Cómo apunto un tiro?', a: 'Toca el campo donde se tiró: la app sabe de qué equipo es (por la canasta) y si vale 2 o 3. Después elige quién tiró y pulsa "Anotado" o "Fallado". Si entra, elige quién asistió (o "Sin asistencia"); si falla, quién cogió el rebote, "Rival" o "Fuera". Al elegir, el panel se cierra solo.' },
      { q: 'He tocado mal el campo', a: 'Toca otro sitio y el punto se mueve. Para quitarlo, pulsa "Quitar punto".' },
      { q: '¿Y los tiros libres, rebotes, pérdidas o faltas?', a: 'Toca el jugador (o "Rival") y después la acción: tiro libre anotado o fallado, rebote, asistencia, pérdida, robo, tapón o falta (personal, técnica o antideportiva). Con 5 faltas el jugador queda eliminado; con 2 técnicas, 2 antideportivas o una de cada, descalificado. La técnica al entrenador está en el menú del partido.' },
      { q: '¿Cómo empieza el reloj?', a: 'Al empezar el partido, la app pregunta quién gana el salto inicial: al marcarlo arranca el reloj. Después, para pararlo o reanudarlo (en los tiros libres, por ejemplo), toca el reloj. Si lo mantienes pulsado, puedes ajustarlo.' },
      { q: '¿Qué pasa al pedir un tiempo muerto?', a: 'Con el botón "T. muerto" eliges el equipo: el reloj se para y aparece "Partido pausado". El partido se ve detrás, pero no se puede tocar hasta pulsar "Reanudar", que vuelve a arrancar el reloj. Si fue un error, puedes quitarlo desde el mismo aviso.' },
      { q: 'Me he equivocado al apuntar una jugada', a: 'El botón de deshacer borra la última jugada. Después del partido, en el resumen, "Jugada a jugada" te deja corregir, borrar o añadir jugadas olvidadas, y todo se recalcula.' },
      { q: '¿Cómo hago los cambios?', a: 'Con el botón "Cambios": eliges quién sale y quién entra. Los cambios dan los minutos, el +/- y los quintetos.' },
      { q: '¿Qué canasta ataca cada equipo?', a: 'Encima del campo sale el nombre de cada equipo con una flecha hacia la canasta que ataca. Si al empezar está al revés, pulsa el botón de cambiar de lado. En el descanso, la app cambia de canasta sola, como en la pista.' },
      { q: '¿Qué pasa si se cierra la app en mitad del partido?', a: 'No se pierde nada: cada jugada se guarda al momento y el reloj sigue descontando el tiempo real. Abre el partido desde la pestaña Partidos y sigue.' },
      { q: '¿Cómo llevo las estadísticas del rival?', a: 'Se elige al preparar el partido, en Opciones: "jugador a jugador" (por dorsal), "solo equipo" o "solo marcador". Con más detalle del rival hay más análisis, pero lleva más trabajo.' },
    ],
  },
  {
    title: 'Estadísticas e informes',
    items: [
      { q: '¿Por qué algunas estadísticas salen con "—"?', a: 'Porque no se registró lo que hace falta para calcularlas. Por ejemplo, sin pérdidas no se pueden calcular las posesiones. Al elegir las estadísticas del partido, la app avisa de lo que se pierde.' },
      { q: '¿Qué es la valoración?', a: 'Es la fórmula de la FEB: puntos, rebotes, asistencias, recuperaciones, tapones y faltas recibidas, menos tiros fallados, pérdidas y faltas cometidas. Con ella se elige el jugador destacado del partido.' },
      { q: '¿Cómo saco un PDF?', a: 'Hay informe del partido (en su resumen), ficha del jugador (en su ficha), informe de la temporada (en Estadísticas) y plantilla (en Plantilla). Se abre el menú Compartir para enviarlo por WhatsApp, correo o guardarlo.' },
      { q: '¿Cómo comparto el resultado en redes?', a: 'En el resumen del partido, "Imagen del resultado". Puedes elegir el estilo y qué mostrar (parciales, jugador destacado, anotadores) y compartirla.' },
      { q: '¿Puedo ver el vídeo del partido junto a las jugadas?', a: 'Sí. En el resumen, "Vídeo del partido": pega un enlace de YouTube o de Google Drive, o elige un vídeo del dispositivo. Sincroniza un momento (por ejemplo, el salto inicial) y al tocar una jugada el vídeo salta a ella. Con Google Drive solo se puede ver, no saltar.' },
    ],
  },
  {
    title: 'Entrenamientos',
    items: [
      { q: '¿Cómo planifico un entrenamiento?', a: 'En Inicio, Entrenamientos: di cuántos vienen, cuánto dura y qué quieres trabajar (viene propuesto con lo que detecta el análisis). La app propone una sesión que puedes reordenar, cambiar con "Otra propuesta" y guardar.' },
      { q: '¿Para qué sirve "Material disponible"?', a: 'Marca los balones y el material que tienes (conos, picas, fitball…). Solo se proponen ejercicios que puedes hacer con eso. Se recuerda para cada equipo.' },
      { q: '¿De dónde salen los ejercicios?', a: 'Los calentamientos se basan en programas de prevención de lesiones y planes de entrenamiento reconocidos; cada uno indica su fuente. Adáptalos siempre a la edad y el nivel de tus jugadores.' },
    ],
  },
  {
    title: 'Copia de seguridad y datos',
    items: [
      { q: '¿Cómo paso mis datos a otro móvil?', a: 'En el móvil antiguo, Ajustes, Copia de seguridad, "Crear copia ahora", y guárdala (Drive, iCloud Drive, correo…). En el nuevo, al empezar, "Restaurar una copia de seguridad" y elige ese archivo. Vale también de iPhone a Android y al revés.' },
      { q: '¿Qué pasa si pierdo el móvil?', a: 'Si tienes una copia, la restauras en el nuevo. Sin copia no se pueden recuperar: nosotros no tenemos tus datos. Por eso la app te recuerda hacer copia cada 15 días.' },
      { q: '¿Cómo borro todos los datos?', a: 'En Ajustes, Privacidad, "Borrar todos los datos". Te pedirá escribir BORRAR. No se puede deshacer.' },
    ],
  },
  {
    title: 'Bloqueo',
    items: [
      { q: '¿Cómo protejo las fichas con un PIN?', a: 'En Ajustes, "Bloqueo con PIN / Face ID". Puedes elegir cuándo vuelve a pedirlo y usar Face ID o la huella.' },
      { q: 'He olvidado el PIN', a: 'En la pantalla de bloqueo, "¿Has olvidado el PIN?": con el código de desbloqueo de tu móvil (o tu cara o huella) puedes crear uno nuevo.' },
    ],
  },
  {
    title: 'Suscripción',
    items: [
      { q: '¿Qué puedo hacer sin suscripción?', a: 'Todo excepto crear partidos nuevos: equipos, jugadores, consultar y exportar datos y repasar partidos ya jugados.' },
      { q: '¿Cómo cancelo la suscripción?', a: 'Desde los ajustes de suscripciones de tu cuenta de Apple o de Google. Para que no se renueve, cancela al menos 24 horas antes de que termine el periodo. Si cancelas durante el mes de prueba, no se cobra nada.' },
      { q: '¿Sirve en varios dispositivos?', a: 'Sí, en todos los que usen la misma cuenta de Apple (iPhone y iPad) o de Google (Android). No se comparte entre iPhone y Android. Los datos de cada dispositivo son suyos; se pasan con la copia de seguridad.' },
    ],
  },
  {
    title: 'Privacidad',
    items: [
      { q: '¿Podéis ver mis datos?', a: 'No. La app no tiene servidores: todo se queda en tu dispositivo. Los detalles están en la Política de privacidad.' },
      { q: '¿Puedo poner fotos de jugadores menores?', a: 'Sí, pero con el consentimiento de sus familias si tienen menos de 14 años, y sin publicarlas sin permiso. Guarda solo los datos que necesites y activa el bloqueo.' },
    ],
  },
];

/** Preguntas que contienen todas las palabras buscadas (sin distinguir mayúsculas ni tildes) */
export function searchFaq(query: string, groups: readonly FaqGroup[] = FAQ): FaqGroup[] {
  const words = normalizeForCompare(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...groups];
  return groups
    .map((g) => ({ ...g, items: g.items.filter((i) => words.every((w) => normalizeForCompare(`${i.q} ${i.a}`).includes(w))) }))
    .filter((g) => g.items.length > 0);
}
