/**
 * Biblioteca de ejercicios (v2, funcionalidad 14). Lo debe revisar y validar el entrenador
 * (PROYECTO.md §2.1). Datos puros; el filtrado y el planificador están en planner.ts.
 * Los calentamientos basados en fuentes reconocidas están en warmups.ts (PROYECTO.md §4.1.4).
 */
import type { Topic } from '@/lib/stats/analysis';
import type { BallNeed, EquipmentNeed } from './equipment';
import { WARMUP_DRILLS } from './warmups';

export type Phase = 'calentamiento' | 'principal' | 'final';

export type Drill = {
  id: string;
  name: string;
  phase: Phase;
  topics: Topic[];
  minPlayers: number;
  /** Máximo recomendado (null = sin límite) */
  maxPlayers: number | null;
  /** Duración orientativa en minutos */
  minutes: number;
  /** Material descrito para el entrenador (texto libre) */
  material: string;
  /** Material imprescindible, para filtrar según lo que tiene el equipo (sin nada = solo balón) */
  equipment?: readonly EquipmentNeed[];
  /** Balones que hacen falta (por defecto, unos pocos) */
  balls?: BallNeed;
  /**
   * Solo calentamientos: "prevencion" (activación, fuerza, equilibrio, aterrizajes; programas
   * tipo FIFA 11+) o "balon" (calentamiento específico con balón). El planificador pone uno de cada.
   */
  block?: 'prevencion' | 'balon';
  /** De dónde sale el ejercicio (se muestra en el detalle) */
  source?: string;
  description: string;
  steps: string[];
  coachingPoints: string[];
};

export const PHASE_LABELS: Record<Phase, string> = {
  calentamiento: 'Calentamiento',
  principal: 'Parte principal',
  final: 'Parte final',
};

const BASE_DRILLS: readonly Drill[] = [
  // --- Calentamiento ---
  {
    id: 'cal-rueda-entradas',
    name: 'Rueda de entradas',
    phase: 'calentamiento',
    topics: ['tiro_interior'],
    minPlayers: 4,
    maxPlayers: null,
    minutes: 10,
    material: '1 balón cada 2 jugadores, 1 canasta',
    balls: 'pair',
    block: 'balon',
    description: 'Dos filas en los codos. Entrada por derecha e izquierda con rebote y pase a la otra fila.',
    steps: ['Fila de tiradores con balón en el lado derecho, fila de reboteadores en el izquierdo.', 'Entrada en carrera, el reboteador coge el balón y pasa a la fila de tiradores.', 'Cada uno cambia de fila. A los 5 minutos, cambiar de lado (entradas con la izquierda).'],
    coachingPoints: ['Último paso largo y alto', 'Mano exterior al aro', 'Pase al pecho y con ritmo'],
  },
  {
    id: 'cal-manejo-estatico',
    name: 'Manejo de balón estático y en movimiento',
    phase: 'calentamiento',
    topics: ['perdidas'],
    minPlayers: 1,
    maxPlayers: null,
    minutes: 8,
    material: '1 balón por jugador',
    balls: 'each',
    block: 'balon',
    description: 'Bote bajo, cambios de mano, entre piernas y por detrás, primero parados y luego de fondo a fondo.',
    steps: ['2 min: botes bajos y altos con cada mano sin mirar el balón.', '3 min: cambios por delante, entre piernas y por detrás parados.', '3 min: los mismos cambios avanzando de fondo a fondo.'],
    coachingPoints: ['Cabeza levantada', 'Bote protegido con el cuerpo', 'Ritmo creciente'],
  },
  {
    id: 'cal-pases-parejas',
    name: 'Pases por parejas en movimiento',
    phase: 'calentamiento',
    topics: ['juego_colectivo', 'perdidas'],
    minPlayers: 2,
    maxPlayers: null,
    minutes: 8,
    material: '1 balón por pareja',
    balls: 'pair',
    block: 'balon',
    description: 'Parejas que cruzan la pista pasándose el balón sin botar: pecho, picado y por encima de la cabeza.',
    steps: ['Ida con pase de pecho, vuelta con pase picado.', 'Ida con pase por encima de la cabeza, vuelta con pase de béisbol a una mano.', 'Terminar con entrada a canasta.'],
    coachingPoints: ['Pasar al hueco, por delante del compañero', 'Recibir con las manos preparadas', 'Comunicar: nombre del compañero'],
  },
  {
    id: 'cal-movilidad',
    name: 'Movilidad y activación',
    phase: 'calentamiento',
    topics: [],
    minPlayers: 1,
    maxPlayers: null,
    minutes: 8,
    material: 'Ninguno',
    balls: 'none',
    block: 'prevencion',
    description: 'Carrera suave, desplazamientos defensivos, skipping, saltos y movilidad articular.',
    steps: ['2 min de carrera suave.', '3 min de ejercicios de técnica de carrera (skipping, talones, laterales).', '3 min de movilidad de tobillos, caderas y hombros.'],
    coachingPoints: ['Progresivo', 'Postura defensiva baja en los laterales'],
  },

  // --- Rebote ---
  {
    id: 'reb-bloqueo-1c1',
    name: 'Bloqueo del rebote 1c1',
    phase: 'principal',
    topics: ['rebote'],
    minPlayers: 3,
    maxPlayers: 12,
    minutes: 12,
    material: '1 balón, 1 canasta',
    description: 'El entrenador tira y el defensor debe cerrar el rebote a su atacante antes de ir a por el balón.',
    steps: ['Atacante y defensor en el poste bajo o el perímetro.', 'Tira el entrenador; el defensor contacta, gira (pivote) y empuja con la espalda.', 'Gana el rebote: 1 punto. Si coge el atacante, se queda de atacante.'],
    coachingPoints: ['Primero contactar, después buscar el balón', 'Base amplia y brazos arriba', 'Coger el balón con las dos manos y protegerlo'],
  },
  {
    id: 'reb-3c3-cerrar',
    name: '3c3 cerrar rebote',
    phase: 'principal',
    topics: ['rebote', 'defensa'],
    minPlayers: 6,
    maxPlayers: 15,
    minutes: 15,
    material: '1 balón, 1 canasta',
    description: 'Tres atacantes en el perímetro y tres defensores. Tras el tiro, todos cierran rebote; la defensa solo puntúa si coge el rebote.',
    steps: ['El entrenador pasa a un atacante, que tira tras un pase.', 'Cada defensor bloquea a su par.', 'Rebote defensivo = 1 punto a la defensa; rebote ofensivo = canasta posible y 2 puntos al ataque.'],
    coachingPoints: ['Hablar: "¡tengo!"', 'Hombre a hombre antes de mirar el aro', 'El balón llega más lejos en tiros de 3'],
  },
  {
    id: 'reb-ofensivo-crash',
    name: 'Rebote ofensivo: atacar el aro',
    phase: 'principal',
    topics: ['rebote'],
    minPlayers: 4,
    maxPlayers: 12,
    minutes: 10,
    material: '2 balones, 1 canasta',
    description: 'Los atacantes aprenden a evitar el bloqueo (giro, finta, ir por el lado débil) para coger rebotes ofensivos.',
    steps: ['Parejas atacante/defensor. Tira el entrenador desde distintos puntos.', 'El atacante usa finta y giro para pasar al defensor.', 'Si coge el rebote, finaliza rápido o sale a tirar de nuevo.'],
    coachingPoints: ['Anticipar dónde cae el balón (lado contrario al tiro)', 'No quedarse mirando: moverse antes del contacto'],
  },

  // --- Pérdidas / manejo ---
  {
    id: 'per-presion-2c1',
    name: 'Salir de la presión 2c1',
    phase: 'principal',
    topics: ['perdidas'],
    minPlayers: 3,
    maxPlayers: 12,
    minutes: 12,
    material: '1 balón cada 3 jugadores',
    balls: 'pair',
    description: 'Un botador y un apoyo contra un defensor que presiona en pista entera. Pasar medio campo sin perder el balón.',
    steps: ['Saque desde el fondo, el defensor presiona al receptor.', 'El botador avanza; si le encierran, pasa al apoyo.', 'Rotar los papeles cada repetición.'],
    coachingPoints: ['Proteger el balón con el cuerpo', 'Bote de protección ante la presión', 'El apoyo siempre en línea de pase'],
  },
  {
    id: 'per-rondo',
    name: 'Rondo de pases 4c2',
    phase: 'principal',
    topics: ['perdidas', 'juego_colectivo'],
    minPlayers: 6,
    maxPlayers: 12,
    minutes: 10,
    material: '1 balón, conos para limitar un cuadrado',
    equipment: ['conos'],
    description: 'Cuatro atacantes sin botar mantienen el balón frente a dos defensores dentro de un cuadrado.',
    steps: ['Cuadrado de unos 6×6 m. Prohibido botar.', 'Si un defensor toca el balón, cambia con el que perdió.', 'Cuenta de pases seguidos como reto.'],
    coachingPoints: ['Fintar antes de pasar', 'Ocupar los espacios libres', 'Pases cortos y tensos'],
  },
  {
    id: 'per-toma-decisiones',
    name: 'Ataque 3c2 con lectura',
    phase: 'principal',
    topics: ['perdidas', 'juego_colectivo'],
    minPlayers: 5,
    maxPlayers: 15,
    minutes: 12,
    material: '1 balón, 1 canasta',
    description: 'Superioridad 3c2 en media pista: el ataque debe encontrar el pase al jugador libre en menos de 3 pases.',
    steps: ['Tres atacantes desde medio campo contra dos defensores en tandem.', 'Leer la ayuda y pasar al libre.', 'Los dos últimos defensores atacan en la siguiente repetición.'],
    coachingPoints: ['Atacar el aro para fijar defensores', 'Pase extra si hay uno más libre', 'Evitar pases bombeados'],
  },

  // --- Tiros libres ---
  {
    id: 'tl-rutina',
    name: 'Rutina de tiro libre',
    phase: 'final',
    topics: ['tiro_libre'],
    minPlayers: 1,
    maxPlayers: null,
    minutes: 8,
    material: '1 balón cada 2-3 jugadores',
    balls: 'pair',
    description: 'Cada jugador crea y repite su rutina (botes, respiración, mirada al aro) y lanza series de 10.',
    steps: ['Series de 2 tiros como en el partido.', 'Apuntar anotados de 10.', 'Cambiar de canasta cada serie.'],
    coachingPoints: ['Siempre la misma rutina', 'Codo alineado con el aro', 'Acompañar el tiro con la muñeca'],
  },
  {
    id: 'tl-presion',
    name: 'Tiros libres bajo presión',
    phase: 'final',
    topics: ['tiro_libre', 'final_partido'],
    minPlayers: 4,
    maxPlayers: null,
    minutes: 10,
    material: '1 balón, 1 canasta',
    description: 'Tiros libres después de esfuerzo físico y con consecuencia por equipos (si se falla, carrera para todos).',
    steps: ['Sprint de ida y vuelta antes de cada pareja de tiros.', 'Por equipos: el equipo que llegue antes a 10 anotados gana.', 'Simular situaciones: "quedan 5 segundos, perdemos de 1".'],
    coachingPoints: ['Respirar antes de tirar', 'Rutina igual que en reposo'],
  },

  // --- Tiro exterior ---
  {
    id: 'te-5-puntos',
    name: 'Tiro desde 5 puntos',
    phase: 'principal',
    topics: ['tiro_exterior'],
    minPlayers: 2,
    maxPlayers: 12,
    minutes: 12,
    material: '2 balones por canasta',
    description: 'Tiro tras recepción en esquinas, alas y frontal, por parejas (tirador y pasador-reboteador).',
    steps: ['5 tiros en cada posición, luego cambio de papel.', 'Apuntar anotados para medir el progreso.', 'Variante: desde la línea de 3 según la categoría.'],
    coachingPoints: ['Pies preparados antes de recibir', 'Equilibrio y caída en el mismo sitio', 'Mismo gesto en todos los tiros'],
  },
  {
    id: 'te-tras-bote',
    name: 'Tiro tras bote y cambio de dirección',
    phase: 'principal',
    topics: ['tiro_exterior'],
    minPlayers: 1,
    maxPlayers: 12,
    minutes: 10,
    material: '1 balón por jugador, conos',
    balls: 'each',
    equipment: ['conos'],
    description: 'Desde el centro, ataque al cono, cambio de dirección y tiro en suspensión.',
    steps: ['Cono en el codo o el ala.', 'Cambio por delante / entre piernas y tiro.', 'Alternar lados.'],
    coachingPoints: ['Parada en uno o dos tiempos equilibrada', 'Subir en vertical'],
  },
  {
    id: 'te-concurso',
    name: 'Concurso de tiro por equipos',
    phase: 'final',
    topics: ['tiro_exterior', 'concentracion'],
    minPlayers: 4,
    maxPlayers: null,
    minutes: 8,
    material: '1 balón por equipo, 1 canasta por equipo',
    description: 'Equipos que compiten por llegar antes a un número de canastas desde distintas posiciones.',
    steps: ['Equipos de 3-5 jugadores por canasta.', 'Cada canasta suma 1; desde la esquina, 2.', 'Gana quien llegue antes a 21.'],
    coachingPoints: ['Calidad sobre velocidad', 'Animar a los compañeros'],
  },

  // --- Tiro interior ---
  {
    id: 'ti-mikan',
    name: 'Mikan y finalizaciones cerca del aro',
    phase: 'principal',
    topics: ['tiro_interior'],
    minPlayers: 1,
    maxPlayers: 12,
    minutes: 8,
    material: '1 balón por canasta',
    description: 'Ganchos alternos sin que el balón toque el suelo, después finalizaciones con contacto.',
    steps: ['1 min de Mikan clásico.', 'Mikan inverso (reversos).', 'Finalizar con contacto: el entrenador empuja con un escudo o la mano.'],
    coachingPoints: ['Balón siempre arriba', 'Usar el tablero', 'Finalizar con las dos manos'],
  },
  {
    id: 'ti-poste-bajo',
    name: 'Juego en el poste bajo 1c1',
    phase: 'principal',
    topics: ['tiro_interior'],
    minPlayers: 3,
    maxPlayers: 12,
    minutes: 12,
    material: '1 balón, 1 canasta',
    description: 'Recepción en el poste bajo y movimientos: giro, finta y paso de salida.',
    steps: ['Pasador en el ala, atacante y defensor en el poste.', 'El atacante sella, recibe y juega 1c1.', 'Tres posesiones y rotación.'],
    coachingPoints: ['Pedir el balón con la mano lejos del defensor', 'Sentir al defensor antes de girar'],
  },

  // --- Defensa ---
  {
    id: 'def-zigzag',
    name: 'Defensa en zigzag',
    phase: 'principal',
    topics: ['defensa', 'faltas'],
    minPlayers: 2,
    maxPlayers: null,
    minutes: 10,
    material: '1 balón por pareja',
    balls: 'pair',
    description: 'El atacante avanza en zigzag de fondo a fondo y el defensor le corta el camino sin usar las manos.',
    steps: ['Primera ida: el defensor con las manos atrás.', 'Segunda: defensa normal, el atacante intenta ganar la posición.', 'Cambio de papeles.'],
    coachingPoints: ['Pies, no manos (evita faltas)', 'Cadera por delante del atacante', 'No cruzar los pies'],
  },
  {
    id: 'def-closeouts',
    name: 'Cierres (closeouts) y 1c1',
    phase: 'principal',
    topics: ['defensa', 'tiro_exterior'],
    minPlayers: 2,
    maxPlayers: 12,
    minutes: 10,
    material: '1 balón cada 2 jugadores',
    balls: 'pair',
    description: 'El defensor sale desde la zona a cerrar al tirador con pasos cortos al final y juega el 1c1.',
    steps: ['Defensor en la zona con el balón; pasa al atacante en el perímetro.', 'Sale a cerrar: carrera y pasos cortos con la mano arriba.', 'Se juega 1c1 hasta canasta o rebote defensivo.'],
    coachingPoints: ['Llegar equilibrado', 'Mano arriba en el tiro, sin saltar', 'Negar el lado fuerte'],
  },
  {
    id: 'def-ayudas-4c4',
    name: '4c4 de ayudas y rotaciones',
    phase: 'principal',
    topics: ['defensa'],
    minPlayers: 8,
    maxPlayers: 15,
    minutes: 15,
    material: '1 balón, 1 canasta',
    description: 'Cuatro contra cuatro en media pista trabajando la posición de ayuda (lado débil) según donde está el balón.',
    steps: ['Pases sin botar al principio: la defensa se coloca en cada pase.', 'Después, ataque libre: la defensa ayuda y recupera.', 'Puntúa la defensa con cada parada.'],
    coachingPoints: ['Ver balón y par (triángulo)', 'Hablar en las ayudas', 'Recuperar con cierre controlado'],
  },
  {
    id: 'def-sin-faltas',
    name: 'Defensa sin faltas (verticalidad)',
    phase: 'principal',
    topics: ['faltas', 'defensa'],
    minPlayers: 4,
    maxPlayers: 12,
    minutes: 10,
    material: '1 balón, 1 canasta',
    description: 'Situaciones de 1c1 cerca del aro donde el defensor practica saltar en vertical con los brazos arriba.',
    steps: ['El atacante penetra y finaliza; el defensor llega a la posición y salta en vertical.', 'Si el entrenador pita falta, el defensor sale a la pista contraria y vuelve.'],
    coachingPoints: ['Brazos arriba y en vertical', 'Llegar antes que el atacante', 'No golpear el balón desde abajo'],
  },

  // --- Juego colectivo ---
  {
    id: 'jc-pasar-cortar',
    name: 'Pasar y cortar 3c0 → 3c3',
    phase: 'principal',
    topics: ['juego_colectivo'],
    minPlayers: 3,
    maxPlayers: 15,
    minutes: 12,
    material: '1 balón, 1 canasta',
    description: 'Movimiento continuo: pasar, cortar a canasta y reemplazar. Primero sin defensa y después 3c3.',
    steps: ['3c0: pase y corte, el siguiente ocupa el hueco.', '3c3: misma regla; solo vale canasta tras corte o tras 3 pases.'],
    coachingPoints: ['Cortar fuerte y con cambio de ritmo', 'Espaciado de 4-5 metros'],
  },
  {
    id: 'jc-contraataque',
    name: 'Contraataque 3c2 + 2c1',
    phase: 'principal',
    topics: ['juego_colectivo', 'defensa'],
    minPlayers: 5,
    maxPlayers: null,
    minutes: 12,
    material: '1 balón, 2 canastas',
    description: 'Clásico ida y vuelta: tres atacan contra dos y, al acabar, dos de ellos vuelven contra el que tiró.',
    steps: ['3c2 hacia una canasta.', 'El que tira o pierde el balón defiende el 2c1 de vuelta.', 'Rotación continua de grupos.'],
    coachingPoints: ['Calles exteriores abiertas', 'Decidir rápido', 'El defensor retrasa y aguanta'],
  },
  {
    id: 'jc-5c0-sistema',
    name: '5c0 y 5c5 de sistemas',
    phase: 'principal',
    topics: ['juego_colectivo', 'perdidas'],
    minPlayers: 5,
    maxPlayers: null,
    minutes: 15,
    material: '1 balón, 1 canasta',
    description: 'Repetir las jugadas del equipo sin defensa y después con defensa a media intensidad.',
    steps: ['5c0: cada jugada 3 veces con todas sus opciones.', '5c5: la defensa empieza pasiva y sube de intensidad.'],
    coachingPoints: ['Timing de bloqueos y cortes', 'Leer la defensa antes de forzar'],
  },

  // --- Final de partido / concentración ---
  {
    id: 'fp-situaciones',
    name: 'Situaciones de final de partido',
    phase: 'principal',
    topics: ['final_partido', 'concentracion'],
    minPlayers: 8,
    maxPlayers: null,
    minutes: 15,
    material: '1 balón, 1 canasta, marcador',
    description: 'Partidillos cortos con marcador y tiempo concreto: "quedan 1:00, ganamos de 3, tenemos balón".',
    steps: ['Plantear 4-5 situaciones distintas.', 'Jugar cada una 2 veces cambiando los papeles.', 'Comentar las decisiones después.'],
    coachingPoints: ['Gestionar el reloj', 'Faltas tácticas solo si conviene', 'Asegurar el rebote defensivo'],
  },
  {
    id: 'conc-partidillo-parciales',
    name: 'Partidillo por parciales',
    phase: 'principal',
    topics: ['concentracion', 'defensa'],
    minPlayers: 8,
    maxPlayers: null,
    minutes: 15,
    material: '1 balón, 2 canastas',
    description: '5c5 en el que se gana por parciales de 2 minutos: el objetivo es no encajar rachas.',
    steps: ['Bloques de 2 minutos, cada uno es un "minipartido".', 'Si un equipo encaja 3 canastas seguidas, pierde el bloque.', 'Al final se cuentan los bloques ganados.'],
    coachingPoints: ['Volver rápido en defensa', 'Pedir calma tras una canasta en contra'],
  },
  {
    id: 'fin-estiramientos',
    name: 'Vuelta a la calma y estiramientos',
    phase: 'final',
    topics: [],
    minPlayers: 1,
    maxPlayers: null,
    minutes: 7,
    material: 'Ninguno',
    balls: 'none',
    description: 'Estiramientos suaves y comentario final del entrenamiento.',
    steps: ['Estiramientos de piernas, cadera y espalda.', 'Repasar lo trabajado y lo que toca en el próximo partido.'],
    coachingPoints: ['Respiración tranquila', 'Feedback positivo'],
  },
];

export const DRILLS: readonly Drill[] = [...BASE_DRILLS, ...WARMUP_DRILLS];

export const drillById = (id: string) => DRILLS.find((d) => d.id === id) ?? null;
