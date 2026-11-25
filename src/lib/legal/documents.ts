/**
 * Política de privacidad y condiciones de uso (pedido por el usuario el 2026-11-25). Textos puros →
 * __tests__/legal-test.ts. Se muestran en la app (`app/legal/[doc].tsx`) y se pueden pasar a
 * Markdown (`legalToMarkdown`) para publicarlos en una web, que es lo que piden Apple y Google.
 *
 * Basados en (detalle y enlaces en PROYECTO.md §7):
 * - RGPD (Reglamento UE 2016/679): art. 13 (qué hay que informar), art. 4.7 (responsable),
 *   art. 2.2 c y considerando 18 (actividad personal o doméstica), arts. 15-22 (derechos).
 * - LOPDGDD (LO 3/2018): art. 11 (información por capas: primero lo básico) y art. 7 (menores:
 *   consienten desde los 14 años; por debajo, sus padres o tutores).
 * - LO 1/1982, art. 3, y LO 1/1996, art. 4: imagen de los menores.
 * - LSSI (Ley 34/2002), art. 10: datos del titular.
 * - TRLGDCU (RDLeg 1/2007): arts. 102-104 (desistimiento), 114 y ss. (conformidad de contenidos y
 *   servicios digitales), 86 y 90.2 (cláusulas abusivas y tribunal del domicilio del consumidor).
 * - Apple: App Review Guidelines 3.1.2 y 5.1.1, App Privacy Details y los términos mínimos del EULA
 *   del desarrollador. Google Play: políticas de Datos de usuario, Seguridad de los datos y
 *   Suscripciones. YouTube API Services: política para desarrolladores (avisar de su uso, enlazar
 *   sus Condiciones y la Política de privacidad de Google, y que el usuario las acepte).
 *
 * La plataforma europea de resolución de litigios en línea (ODR) se suprimió el 20/07/2025
 * (Reglamento UE 2024/3228), así que ya no se enlaza.
 */
import { APP_NAME, LEGAL_UPDATED, OWNER, ownerField } from './owner';

export type LegalLink = { label: string; url: string };
export type LegalBlock = { p: string } | { list: string[] } | { table: [string, string][] } | { links: LegalLink[] };
export type LegalSection = { heading: string; blocks: LegalBlock[] };
export type LegalDocId = 'privacidad' | 'condiciones';
export type LegalDoc = { id: LegalDocId; title: string; updated: string; intro: string; sections: LegalSection[] };

export const LINKS = {
  youtubeTerms: { label: 'Condiciones de servicio de YouTube', url: 'https://www.youtube.com/t/terms' },
  googlePrivacy: { label: 'Política de privacidad de Google', url: 'https://policies.google.com/privacy' },
  aepd: { label: 'Agencia Española de Protección de Datos', url: 'https://www.aepd.es' },
  appleRefund: { label: 'Solicitar un reembolso a Apple', url: 'https://reportaproblem.apple.com' },
  appleSubscriptions: { label: 'Gestionar suscripciones en Apple', url: 'https://apps.apple.com/account/subscriptions' },
  googleSubscriptions: { label: 'Gestionar suscripciones en Google Play', url: 'https://play.google.com/store/account/subscriptions' },
  googlePlayTerms: { label: 'Condiciones de servicio de Google Play', url: 'https://play.google.com/about/play-terms/' },
  appleEula: { label: 'Contrato de licencia estándar de Apple', url: 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/' },
} as const;

type Owner = typeof OWNER;

const ownerBlock = (o: Owner): LegalBlock => ({
  table: [
    ['Titular', ownerField('name', o)],
    ['NIF', ownerField('nif', o)],
    ['Domicilio', ownerField('address', o)],
    ['Correo electrónico', ownerField('email', o)],
  ],
});

// --- Política de privacidad -----------------------------------------------------------

export function privacyPolicy(o: Owner = OWNER): LegalDoc {
  const email = ownerField('email', o);
  return {
    id: 'privacidad',
    title: 'Política de privacidad',
    updated: LEGAL_UPDATED,
    intro: `Aquí te explicamos qué datos maneja ${APP_NAME}, dónde se guardan y quién puede verlos. Lo más importante: la app no tiene cuentas ni servidores. Todo lo que registras se guarda solo en tu dispositivo y nosotros no tenemos acceso a ello.`,
    sections: [
      {
        heading: 'Información básica',
        blocks: [
          {
            table: [
              ['Responsable', `${ownerField('name', o)} (${email})`],
              ['Datos que tratamos', 'Solo los que nos envíes si nos escribes y, en su caso, los datos de los pedidos que nos facilitan Apple o Google. Lo que registras en la app (equipos, jugadores, fotos, partidos) no lo recibimos: se queda en tu dispositivo.'],
              ['Finalidad', 'Responder a tus consultas y gestionar la suscripción, las incidencias y nuestras obligaciones legales.'],
              ['Legitimación', 'Tu consentimiento al escribirnos y nuestro interés legítimo en atenderte; la ejecución del contrato de suscripción; el cumplimiento de obligaciones legales.'],
              ['Destinatarios', 'No cedemos datos a terceros, salvo obligación legal.'],
              ['Derechos', 'Acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad, y reclamar ante la Agencia Española de Protección de Datos.'],
              ['Más información', 'En los apartados siguientes.'],
            ],
          },
        ],
      },
      {
        heading: '1. Quién es el responsable',
        blocks: [ownerBlock(o), { p: `Para cualquier cuestión sobre privacidad, escríbenos a ${email}.` }],
      },
      {
        heading: '2. Lo que guardas en la app se queda en tu dispositivo',
        blocks: [
          { p: `${APP_NAME} funciona sin conexión, sin registro y sin cuentas. Lo que introduces se guarda en la memoria de tu dispositivo, en el espacio reservado a la app:` },
          {
            list: [
              'Equipos y temporadas: nombre, categoría, escudo, color, club, competición y cuerpo técnico.',
              'Jugadores: nombre, apellidos, apodo, dorsal y, si los añades, foto, posición, fecha de nacimiento, altura, peso, mano dominante y notas.',
              'Partidos, jugadas y estadísticas; enlaces a vídeos; entrenamientos; ajustes de la app.',
            ],
          },
          { p: 'Nosotros no recibimos, no vemos y no podemos recuperar esa información. No hay servidores propios, ni analítica, ni publicidad, ni seguimiento, ni venta de datos. La app no usa cookies propias.' },
        ],
      },
      {
        heading: '3. Si registras datos de otras personas (por ejemplo, de menores)',
        blocks: [
          { p: 'Cuando registras datos de tus jugadores, eres tú (o tu club) quien decide qué datos guardar y para qué. Por eso, según el RGPD, el responsable de esos datos eres tú o tu club, no nosotros. Nosotros te damos la herramienta, pero no tratamos esos datos por tu cuenta: no somos encargados del tratamiento.' },
          { p: 'El RGPD no se aplica a lo que hace una persona en un ámbito exclusivamente personal o doméstico, pero llevar las estadísticas de un equipo de un club suele quedar fuera de ese ámbito. Te recomendamos:' },
          {
            list: [
              'Guarda solo los datos que necesites. La foto, la fecha de nacimiento, el peso y las notas son opcionales.',
              'Informa a los jugadores y, si son menores, a sus familias, de que llevas sus estadísticas y de qué datos guardas. Normalmente lo hace el club al inscribirlos.',
              'Para hacer y guardar fotos de menores de 14 años, cuenta con el consentimiento de sus padres, madres o tutores. Desde los 14 años pueden consentir ellos mismos si tienen madurez suficiente (art. 7 de la LOPDGDD y art. 3 de la Ley Orgánica 1/1982).',
              'No publiques fotos, informes ni la imagen del resultado con datos de menores sin ese consentimiento: guardar un dato no es lo mismo que publicarlo.',
              'Activa el bloqueo de la app con PIN, Face ID o huella, y protege tu dispositivo con un código.',
              'Borra los datos que ya no necesites, por ejemplo los de jugadores que dejaron el equipo.',
              'Guarda las copias de seguridad en un sitio seguro: llevan todos los datos y las fotos.',
            ],
          },
          { p: 'Si eres jugador o familiar y quieres ejercer tus derechos sobre datos que ha registrado un entrenador, dirígete a él o a tu club: nosotros no tenemos esos datos.' },
        ],
      },
      {
        heading: '4. Permisos del dispositivo',
        blocks: [
          {
            list: [
              'Cámara: solo para hacer la foto del escudo o de un jugador cuando tú lo pides.',
              'Fotos y vídeos: se eligen con el selector del propio sistema y la app solo recibe lo que eliges. Del vídeo de un partido solo guarda la referencia, no lo copia.',
              'Face ID, Touch ID o huella: si activas el desbloqueo biométrico, la comprobación la hace el sistema. La app solo recibe si ha sido correcta o no; nunca accede a tus datos biométricos.',
              'La app no usa el micrófono, la ubicación ni los contactos.',
            ],
          },
        ],
      },
      {
        heading: '5. El PIN de bloqueo',
        blocks: [
          { p: 'Si activas el bloqueo, el PIN no se guarda tal cual: se guarda una huella cifrada (SHA-256 con sal) en el almacén seguro del sistema (el llavero en iPhone y iPad; el almacén de claves en Android). No sale del dispositivo ni viaja en las copias de seguridad.' },
        ],
      },
      {
        heading: '6. Copias de seguridad',
        blocks: [
          {
            list: [
              'Copia automática del sistema: si la tienes activada, la copia de iCloud (iPhone y iPad) o la de Google (Android) incluye los datos de la app. La gestionan Apple o Google según sus condiciones; nosotros no tenemos acceso.',
              'Copia manual: el archivo de copia contiene todos los datos y fotos sin cifrar. Lo guardas tú donde elijas (Google Drive, iCloud Drive, correo…) y queda sujeto a las condiciones de ese servicio. Trátalo como un documento con datos personales.',
            ],
          },
        ],
      },
      {
        heading: '7. Cuándo salen datos de tu dispositivo',
        blocks: [
          { p: 'Solo en estos casos, y siempre porque tú lo haces:' },
          {
            list: [
              'Compartir: al compartir un PDF, la imagen del resultado o una copia, se abre el menú Compartir del sistema y tú eliges el destino (WhatsApp, correo…). Desde ahí se aplican las condiciones de esa app.',
              'Vídeos de YouTube: si enlazas un vídeo de YouTube, se reproduce con el reproductor oficial de YouTube. La app usa los servicios de la API de YouTube (YouTube API Services). Al reproducirlo, Google recibe datos técnicos como tu dirección IP y datos del dispositivo, y puede guardar y leer cookies o tecnologías similares en tu dispositivo, según la Política de privacidad de Google. Al usar esta función aceptas las Condiciones de servicio de YouTube.',
              'Vídeos de Google Drive: se abren con el visor de Google Drive, que también trata datos según la Política de privacidad de Google.',
              'Vídeos de tu dispositivo: se reproducen en el propio dispositivo; no se envía nada.',
              'Contactar: abre tu app de correo con un mensaje que incluye la versión de la app y del sistema, para ayudarnos con la incidencia. Puedes borrar esos datos antes de enviarlo.',
              'Valorar la app: abre la página de la app en la App Store o en Google Play.',
              'Compras: la suscripción se compra y se gestiona a través de Apple (App Store) o Google (Google Play), que tratan los datos de pago según sus políticas. Nosotros nunca vemos tu tarjeta ni tus datos de pago. Para saber si la suscripción está activa, la app lo consulta a la tienda desde tu dispositivo.',
            ],
          },
          { links: [LINKS.googlePrivacy, LINKS.youtubeTerms] },
        ],
      },
      {
        heading: '8. Datos que sí podemos llegar a tratar nosotros',
        blocks: [
          {
            list: [
              'Si nos escribes: tu dirección de correo, tu nombre si lo incluyes, el contenido del mensaje y los datos técnicos que vayan en él. Los usamos para responderte y, si es una sugerencia, para mejorar la app. Base: tu consentimiento al escribirnos y nuestro interés legítimo en atender las consultas (art. 6.1 a y f del RGPD). Los conservamos el tiempo necesario para resolver la consulta y, después, hasta un año, salvo que hagan falta más tiempo para atender una reclamación.',
              'Si compras la suscripción: Apple y Google nos facilitan informes de ventas, normalmente agregados. En su caso pueden incluir datos de un pedido (identificador, fecha, país e importe), que usamos solo para gestionar la suscripción, los reembolsos y nuestras obligaciones contables y fiscales. Base: el contrato y el cumplimiento de obligaciones legales (art. 6.1 b y c del RGPD). Los conservamos durante los plazos que exigen las leyes fiscales y mercantiles.',
              'No elaboramos perfiles ni tomamos decisiones automatizadas sobre ti.',
            ],
          },
        ],
      },
      {
        heading: '9. Destinatarios y transferencias internacionales',
        blocks: [
          { p: 'No cedemos tus datos a terceros, salvo obligación legal. Apple, Google y YouTube son responsables de lo que tratan en sus propios servicios y pueden transferir datos fuera del Espacio Económico Europeo con las garantías que describen en sus políticas.' },
        ],
      },
      {
        heading: '10. Cuánto tiempo se conservan los datos de la app',
        blocks: [
          { p: 'En tu dispositivo, hasta que tú los borres: puedes borrar un jugador, un partido, un equipo o todo a la vez (en Ajustes, Privacidad, "Borrar todos los datos"). Al desinstalar la app, el sistema borra sus datos, salvo los que ya estén en copias de seguridad. En iPhone, el llavero puede conservar la huella del PIN tras desinstalar, pero una instalación nueva no la usa.' },
        ],
      },
      {
        heading: '11. Tus derechos',
        blocks: [
          { p: `Puedes pedirnos acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad de los datos que tratamos nosotros (apartado 8), y retirar tu consentimiento en cualquier momento, escribiendo a ${email}. Te responderemos en el plazo de un mes. Si no estás conforme, puedes presentar una reclamación ante la Agencia Española de Protección de Datos (www.aepd.es; calle Jorge Juan 6, 28001 Madrid).` },
          { p: 'Los datos de la app los controlas tú directamente: puedes consultarlos, corregirlos, exportarlos (copia de seguridad o PDF) y borrarlos desde la propia app.' },
          { links: [LINKS.aepd] },
        ],
      },
      {
        heading: '12. Menores',
        blocks: [
          { p: 'La app está pensada para entrenadores y personas mayores de edad. No está dirigida a menores de 14 años y no recogemos datos de menores. Los datos de jugadores menores que se registren en la app son responsabilidad de quien los registra (apartado 3).' },
        ],
      },
      {
        heading: '13. Seguridad',
        blocks: [
          { p: 'Los datos se guardan en el espacio privado de la app, que el sistema protege frente a otras apps. Te recomendamos usar un código de desbloqueo en tu dispositivo, activar el bloqueo de la app y mantener el sistema actualizado.' },
        ],
      },
      {
        heading: '14. Cambios en esta política',
        blocks: [
          { p: 'Si cambiamos esta política, lo verás en la app con la nueva fecha. Si un cambio afecta a cómo tratamos tus datos, te lo explicaremos de forma destacada antes de que se aplique.' },
        ],
      },
      {
        heading: '15. Normativa',
        blocks: [
          { p: 'Reglamento (UE) 2016/679, General de Protección de Datos (RGPD); Ley Orgánica 3/2018, de Protección de Datos Personales y garantía de los derechos digitales (LOPDGDD); y Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI).' },
        ],
      },
    ],
  };
}

// --- Condiciones de uso -------------------------------------------------------------------

export function termsOfUse(o: Owner = OWNER): LegalDoc {
  const email = ownerField('email', o);
  return {
    id: 'condiciones',
    title: 'Condiciones de uso',
    updated: LEGAL_UPDATED,
    intro: `Estas condiciones regulan el uso de ${APP_NAME} y de su suscripción. Al descargar o usar la app, las aceptas. Si algo no está claro, escríbenos a ${email}.`,
    sections: [
      { heading: '1. Quién ofrece la app', blocks: [ownerBlock(o)] },
      {
        heading: '2. Qué es la app',
        blocks: [
          { p: `${APP_NAME} es una herramienta para entrenadores de baloncesto: registrar las estadísticas de los partidos, analizarlas, preparar informes y planificar entrenamientos. Funciona sin conexión y guarda los datos solo en tu dispositivo (lo explicamos en la Política de privacidad).` },
        ],
      },
      {
        heading: '3. Quién puede usarla',
        blocks: [
          { p: 'Tienes que ser mayor de edad o contar con la autorización de tus padres o tutores. Si la usas en nombre de un club u otra entidad, declaras que puedes aceptar estas condiciones en su nombre.' },
        ],
      },
      {
        heading: '4. Licencia de uso',
        blocks: [
          { p: 'Te damos una licencia personal, no exclusiva, intransferible y revocable para usar la app en los dispositivos que tengas o controles, según las normas de la tienda donde la hayas descargado. No puedes:' },
          {
            list: [
              'copiar, modificar, descompilar o desmontar la app, salvo en lo que la ley permita expresamente;',
              'venderla, alquilarla, prestarla o sublicenciarla;',
              'eludir o manipular la suscripción o sus comprobaciones;',
              'usarla para fines ilícitos o para tratar datos de otras personas sin base legal.',
            ],
          },
        ],
      },
      {
        heading: '5. Suscripción y prueba gratuita',
        blocks: [
          {
            list: [
              'Sin suscripción puedes usar toda la app excepto crear partidos nuevos: crear equipos y jugadores, consultar y exportar tus datos y repasar partidos ya jugados.',
              'Hay un mes de prueba gratuita, una sola vez por cuenta de Apple o de Google. Al terminar la prueba, si no la has cancelado, empieza la suscripción mensual de pago.',
              'El precio es el que muestra la tienda antes de comprar, con los impuestos incluidos.',
              'La suscripción se renueva automáticamente cada mes y la cobra la tienda en tu cuenta de Apple o de Google. Para que no se renueve, cancélala al menos 24 horas antes de que termine el periodo en curso. Seguirás teniendo acceso hasta el final del periodo ya pagado.',
              'Si cancelas durante la prueba gratuita, no se te cobra nada.',
              'Puedes ver y cancelar la suscripción en cualquier momento desde los ajustes de suscripciones de tu cuenta (App Store o Google Play) o desde la app, en Ajustes, Suscripción.',
              'La suscripción va con tu cuenta de la tienda: sirve en tus dispositivos con la misma cuenta de Apple o de Google, pero no se comparte entre iPhone/iPad y Android. Los datos no se comparten entre dispositivos; se pasan con la copia de seguridad.',
              'Si cambia el precio, la tienda te avisará según sus normas y podrás cancelar antes de que se aplique.',
              'Si la suscripción termina, tus datos se conservan y puedes seguir consultándolos y exportándolos.',
            ],
          },
          { links: [LINKS.appleSubscriptions, LINKS.googleSubscriptions] },
        ],
      },
      {
        heading: '6. Desistimiento y reembolsos',
        blocks: [
          { p: 'Como consumidor tienes, en general, 14 días naturales para desistir de un contrato hecho a distancia, sin necesidad de dar explicaciones (artículos 102 y siguientes del Texto Refundido de la Ley General para la Defensa de los Consumidores y Usuarios). Las compras se hacen a través de Apple o de Google, que gestionan los cobros, los desistimientos y los reembolsos según sus condiciones. Durante la prueba gratuita no hay cobro, así que puedes cancelarla sin coste. Nada de lo anterior limita los derechos que te reconoce la ley.' },
          { links: [LINKS.appleRefund] },
        ],
      },
      {
        heading: '7. Tus datos y tu responsabilidad',
        blocks: [
          { p: 'Los datos que registras son tuyos y se guardan solo en tu dispositivo. Eres responsable de que sean lícitos y de contar con la base legal necesaria, en especial para los datos e imágenes de menores (lo explicamos en el apartado 3 de la Política de privacidad).' },
          { p: 'Como no tenemos acceso a tus datos, no podemos recuperarlos si pierdes el dispositivo, desinstalas la app o se estropea. Haz copias de seguridad con regularidad: la app te lo recuerda.' },
        ],
      },
      {
        heading: '8. Contenido orientativo y ejercicios',
        blocks: [
          { p: 'Las estadísticas, el análisis automático y las recomendaciones son orientativos y dependen de lo que registres. No sustituyen tu criterio como entrenador.' },
          { p: 'Los ejercicios de la biblioteca son propuestas basadas en fuentes del baloncesto y de la prevención de lesiones, que se citan en cada ejercicio. Adáptalos a la edad, el nivel y el estado de tus jugadores y hazlos siempre con supervisión. No son consejo médico: ante una lesión o un problema de salud, consulta a un profesional sanitario.' },
        ],
      },
      {
        heading: '9. Servicios de terceros',
        blocks: [
          { p: 'Algunas funciones usan servicios de terceros, que tienen sus propias condiciones:' },
          {
            list: [
              'Vídeos de YouTube: la app usa los servicios de la API de YouTube (YouTube API Services). Al usar esta función aceptas quedar vinculado por las Condiciones de servicio de YouTube. Google trata los datos según su Política de privacidad.',
              'Vídeos de Google Drive, menú Compartir, correo y tiendas de aplicaciones: se rigen por las condiciones de cada servicio.',
            ],
          },
          { p: 'No controlamos esos servicios ni respondemos de que estén disponibles o de los cambios que hagan.' },
          { links: [LINKS.youtubeTerms, LINKS.googlePrivacy] },
        ],
      },
      {
        heading: '10. Propiedad intelectual',
        blocks: [
          { p: `La app, su código, su diseño y sus textos pertenecen al titular (apartado 1) y están protegidos por la ley. Las marcas de terceros que se mencionan (Apple, App Store, Google Play, YouTube y otras) son de sus titulares; mencionarlas no implica patrocinio ni relación con ellos.` },
        ],
      },
      {
        heading: '11. Actualizaciones y garantía legal',
        blocks: [
          { p: 'Respondemos de que la app y la suscripción sean conformes con lo que se ofrece, en los términos de los artículos 114 y siguientes de la Ley General para la Defensa de los Consumidores y Usuarios, durante todo el tiempo en que se te suministren. Publicaremos las actualizaciones necesarias para que la app siga funcionando y sea segura; te recomendamos instalarlas.' },
          { p: 'Podemos mejorar o cambiar funciones. Si un cambio empeora de forma relevante lo que pagas, te avisaremos con antelación y podrás cancelar la suscripción.' },
        ],
      },
      {
        heading: '12. Responsabilidad',
        blocks: [
          { p: 'Respondemos de los daños que causemos por dolo o negligencia, conforme a la ley. No respondemos de:' },
          {
            list: [
              'la pérdida de datos por causas ajenas a nosotros (pérdida, robo o avería del dispositivo, desinstalar la app o no haber hecho copias);',
              'el uso de la app contrario a estas condiciones o a la ley;',
              'las decisiones deportivas que tomes con la información de la app;',
              'los servicios de terceros del apartado 9.',
            ],
          },
          { p: 'Estas limitaciones no se aplican cuando la ley no lo permite y no limitan los derechos que te reconoce la normativa de consumidores.' },
        ],
      },
      {
        heading: '13. Cambios en estas condiciones',
        blocks: [
          { p: 'Si cambiamos estas condiciones, lo verás en la app con la nueva fecha. Si el cambio es importante, te lo indicaremos de forma destacada; si no estás de acuerdo, puedes dejar de usar la app y cancelar la suscripción.' },
        ],
      },
      {
        heading: '14. Duración y fin',
        blocks: [
          { p: 'Estas condiciones se aplican mientras uses la app. Puedes dejar de usarla cuando quieras: desinstálala y, si la tienes, cancela la suscripción. Podemos terminar tu licencia si incumples gravemente estas condiciones, avisándote antes salvo que la ley no lo exija.' },
        ],
      },
      {
        heading: '15. Condiciones adicionales para iPhone y iPad (App Store)',
        blocks: [
          { p: 'Si descargas la app desde la App Store de Apple, además:' },
          {
            list: [
              'Este contrato es entre tú y el titular, no con Apple. El titular, y no Apple, es el único responsable de la app y de su contenido.',
              'La licencia te permite usar la app en productos de la marca Apple que tengas o controles, según las Normas de uso de las condiciones de la App Store (incluida, en su caso, En Familia).',
              'Apple no tiene ninguna obligación de dar mantenimiento ni asistencia de la app.',
              'Si la app no cumple alguna garantía aplicable, puedes comunicárselo a Apple, que te devolverá el precio que hayas pagado por ella. En la medida máxima que permita la ley, Apple no tendrá ninguna otra obligación de garantía respecto a la app.',
              'El titular, y no Apple, es responsable de atender cualquier reclamación tuya o de terceros relacionada con la app, como reclamaciones por responsabilidad de producto, por no cumplir requisitos legales o normativos, o por la normativa de protección de los consumidores o de privacidad.',
              'Si un tercero reclama que la app infringe sus derechos de propiedad intelectual, el titular, y no Apple, es responsable de investigar, defender, resolver y atender esa reclamación.',
              'Declaras que no estás en un país sometido a embargo por el Gobierno de Estados Unidos ni en ninguna lista de personas sancionadas o restringidas de ese Gobierno.',
              'Debes cumplir las condiciones de terceros que se apliquen al usar la app.',
              'Apple y sus filiales son terceros beneficiarios de este contrato y, una vez que lo aceptas, Apple tendrá derecho a exigir su cumplimiento frente a ti como tercero beneficiario.',
              'Para preguntas, quejas o reclamaciones sobre la app, contacta con el titular en los datos del apartado 1.',
            ],
          },
          { links: [LINKS.appleEula] },
        ],
      },
      {
        heading: '16. Condiciones adicionales para Android (Google Play)',
        blocks: [
          { p: 'Si descargas la app desde Google Play, la compra y la suscripción se rigen también por las Condiciones de servicio de Google Play. Google no es parte de este contrato.' },
          { links: [LINKS.googlePlayTerms] },
        ],
      },
      {
        heading: '17. Ley aplicable, reclamaciones y tribunales',
        blocks: [
          { p: `Estas condiciones se rigen por la ley española, sin perjuicio de las normas de protección de los consumidores del país donde residas que no se puedan excluir. Si tienes una queja, escríbenos primero a ${email} e intentaremos resolverla. También puedes acudir a los servicios de consumo de tu comunidad autónoma. No estamos adheridos a ningún código de conducta ni a ningún sistema de arbitraje de consumo.` },
          { p: 'Si eres consumidor, para cualquier litigio son competentes los juzgados y tribunales de tu domicilio.' },
        ],
      },
    ],
  };
}

export const legalDoc = (id: LegalDocId, o: Owner = OWNER) => (id === 'privacidad' ? privacyPolicy(o) : termsOfUse(o));

/** El documento en Markdown, para publicarlo en una web (las tiendas piden una URL pública, no un PDF) */
export function legalToMarkdown(doc: LegalDoc): string {
  const out: string[] = [`# ${doc.title}`, '', `*Última actualización: ${doc.updated}*`, '', doc.intro, ''];
  for (const s of doc.sections) {
    out.push(`## ${s.heading}`, '');
    for (const b of s.blocks) {
      if ('p' in b) out.push(b.p, '');
      else if ('list' in b) out.push(...b.list.map((i) => `- ${i}`), '');
      else if ('table' in b) out.push('| | |', '|---|---|', ...b.table.map(([k, v]) => `| ${k} | ${v} |`), '');
      else out.push(...b.links.map((l) => `- [${l.label}](${l.url})`), '');
    }
  }
  return out.join('\n');
}
