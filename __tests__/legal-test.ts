/**
 * Textos legales, ayuda, contacto y valorar (PROYECTO.md §7 y §14), e imagen del resultado:
 * colores de la derrota y jugador destacado por valoración.
 */
import { FAQ, searchFaq } from '@/lib/help/faq';
import { legalToMarkdown, LINKS, privacyPolicy, termsOfUse, type LegalDoc } from '@/lib/legal/documents';
import { missingOwnerFields, ownerField } from '@/lib/legal/owner';
import { computeMatch } from '@/lib/stats/engine';
import { cardPalette, cardStyleOptions, defaultCardStyle, standouts } from '@/lib/stats/resultCard';
import { contactMailto, reviewUrl } from '@/lib/support';
import { CTX, oppShot, shot, stat } from '../test-utils/events';

const FULL = { name: 'Ana Pérez López', nif: '12345678Z', address: 'Calle Mayor 1, 28001 Madrid', email: 'hola@ejemplo.es' };
const text = (d: LegalDoc) => legalToMarkdown(d);

describe('datos del titular', () => {
  it('lo que falta se ve como pendiente y se puede listar', () => {
    const empty = { name: '', nif: '', address: '', email: '' };
    expect(missingOwnerFields(empty)).toEqual(['name', 'nif', 'address', 'email']);
    expect(ownerField('email', empty)).toBe('[correo de contacto pendiente]');
    expect(missingOwnerFields(FULL)).toEqual([]);
    expect(text(privacyPolicy(FULL))).not.toContain('pendiente]');
    expect(text(termsOfUse(FULL))).not.toContain('pendiente]');
  });
});

describe('política de privacidad', () => {
  const md = text(privacyPolicy(FULL));
  it('información básica primero (LOPDGDD art. 11) e identidad del responsable (RGPD art. 13)', () => {
    expect(privacyPolicy(FULL).sections[0].heading).toBe('Información básica');
    for (const k of ['Responsable', 'Finalidad', 'Legitimación', 'Destinatarios', 'Derechos']) expect(md).toContain(`| ${k} |`);
    expect(md).toContain('Ana Pérez López');
    expect(md).toContain('12345678Z');
    expect(md).toContain('hola@ejemplo.es');
  });
  it('explica que los datos se quedan en el dispositivo y quién responde de los de los jugadores', () => {
    expect(md).toContain('no tenemos acceso');
    expect(md).toContain('no somos encargados del tratamiento');
    expect(md).toContain('menores de 14 años');
    expect(md).toContain('art. 7 de la LOPDGDD');
  });
  it('YouTube: avisa de que usa sus servicios y enlaza sus condiciones y la privacidad de Google', () => {
    expect(md).toContain('YouTube API Services');
    expect(md).toContain('cookies');
    expect(md).toContain(LINKS.youtubeTerms.url);
    expect(md).toContain(LINKS.googlePrivacy.url);
  });
  it('derechos, plazos, reclamación ante la AEPD y biometría', () => {
    expect(md).toContain('portabilidad');
    expect(md).toContain('plazo de un mes');
    expect(md).toContain('Agencia Española de Protección de Datos');
    expect(md).toContain('nunca accede a tus datos biométricos');
  });
});

describe('condiciones de uso', () => {
  const md = text(termsOfUse(FULL));
  it('suscripción: prueba, renovación, cancelación con 24 h y qué se puede hacer sin pagar', () => {
    expect(md).toContain('un mes de prueba gratuita');
    expect(md).toContain('se renueva automáticamente');
    expect(md).toContain('al menos 24 horas antes');
    expect(md).toContain('excepto crear partidos nuevos');
  });
  it('consumidor: desistimiento, garantía legal, tribunales de su domicilio; sin la plataforma ODR (suprimida)', () => {
    expect(md).toContain('14 días naturales');
    expect(md).toContain('artículos 114 y siguientes');
    expect(md).toContain('tribunales de tu domicilio');
    expect(md).not.toContain('ec.europa.eu/consumers/odr');
  });
  it('YouTube: el usuario acepta sus condiciones; términos mínimos de Apple', () => {
    expect(md).toContain('aceptas quedar vinculado por las Condiciones de servicio de YouTube');
    expect(md).toContain('terceros beneficiarios');
    expect(md).toContain('no con Apple');
    expect(md).toContain('Google no es parte de este contrato');
  });
  it('en Markdown: títulos, listas y enlaces', () => {
    expect(md.startsWith('# Condiciones de uso')).toBe(true);
    expect(md).toContain('## 5. Suscripción y prueba gratuita');
    expect(md).toContain(`- [${LINKS.youtubeTerms.label}](${LINKS.youtubeTerms.url})`);
  });
});

describe('ayuda, contacto y valorar', () => {
  it('preguntas completas y buscador sin tildes ni mayúsculas', () => {
    for (const g of FAQ) for (const i of g.items) expect(i.q.length > 0 && i.a.length > 20).toBe(true);
    expect(searchFaq('')).toHaveLength(FAQ.length);
    const r = searchFaq('PIN OLVIDADO');
    expect(r.flatMap((g) => g.items.map((i) => i.q))).toContain('He olvidado el PIN');
    expect(searchFaq('valoracion').flatMap((g) => g.items).length).toBeGreaterThan(0);
    expect(searchFaq('zzzz')).toEqual([]);
  });
  it('correo con asunto y la versión de la app y del sistema', () => {
    const url = contactMailto('hola@ejemplo.es', { appVersion: '1.0.0', os: 'iOS', osVersion: '27.1' });
    expect(url.startsWith('mailto:hola@ejemplo.es?subject=')).toBe(true);
    expect(decodeURIComponent(url)).toContain('Basket Stats 1.0.0 · iOS 27.1');
  });
  it('valorar: en iPhone, escribir reseña en la App Store; en Android, Google Play; sin ficha, nada', () => {
    expect(reviewUrl('ios', 'https://apps.apple.com/app/id123')).toBe('https://apps.apple.com/app/id123?action=write-review');
    expect(reviewUrl('ios', 'https://apps.apple.com/app/id123?l=es')).toBe('https://apps.apple.com/app/id123?l=es&action=write-review');
    expect(reviewUrl('android', null, 'https://play.google.com/store/apps/details?id=x')).toBe('https://play.google.com/store/apps/details?id=x');
    expect(reviewUrl('ios', null, null)).toBeNull();
  });
});

describe('imagen del resultado', () => {
  const neutral = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return Math.max(r, g, b) - Math.min(r, g, b) <= 12;
  };
  it('en una derrota, solo estilos neutros y nada del color del equipo (aunque sea rojo)', () => {
    expect(cardStyleOptions('derrota').map((o) => o.value)).toEqual(['claro', 'oscuro']);
    expect(defaultCardStyle('derrota')).toBe('claro');
    for (const style of ['claro', 'oscuro', 'equipo'] as const) {
      const p = cardPalette(style, 'derrota', '#D32F2F', '#FFFFFF');
      expect([p.bg, p.fg, p.badge].every(neutral)).toBe(true);
    }
  });
  it('en una victoria, el color del equipo o el oscuro', () => {
    expect(cardStyleOptions('victoria').map((o) => o.value)).toEqual(['equipo', 'oscuro']);
    expect(cardPalette('equipo', 'victoria', '#1565C0', '#FFFFFF').bg).toBe('#1565C0');
  });
  it('jugador destacado por valoración: el nuestro y, si se lleva por dorsal, el del rival', () => {
    // Ana: 5 pts y 1 fallo → val. 4; Bea: 2 pts y 3 rebotes → val. 5 (destaca Bea aunque anote menos). Rival #7: 4 pts; #9: 2
    const s = computeMatch(
      [
        shot('a', 'fg3', true),
        shot('a', 'fg2', true),
        shot('a', 'fg2', false),
        shot('b', 'fg2', true),
        stat('reb_def', 'us', 'b'),
        stat('reb_def', 'us', 'b'),
        stat('reb_def', 'us', 'b'),
        oppShot('fg2', true, { opp_number: '7' }),
        oppShot('fg2', true, { opp_number: '7' }),
        oppShot('fg2', true, { opp_number: '9' }),
      ],
      CTX,
    );
    const names = { a: 'Ana', b: 'Bea' };
    expect(standouts(s, names, 'jugadores')).toEqual({ us: { name: 'Bea', val: 5, pts: 2 }, them: { name: '#7', val: 4, pts: 4 } });
    expect(standouts(s, names, 'equipo').them).toBeNull();
    expect(standouts(computeMatch([], CTX), names, 'jugadores')).toEqual({ us: null, them: null });
  });
});
