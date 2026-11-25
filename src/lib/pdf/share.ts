/**
 * Convierte los informes HTML en PDF (expo-print) y abre el menú Compartir del móvil
 * (expo-sharing): WhatsApp, email, guardar en Archivos/Drive… Todo en el dispositivo.
 */
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File } from 'expo-file-system';
import { imageUri } from '@/lib/imageUri';
import { withLockPaused } from '@/lib/lock/pause';
import type { Match, SquadPlayer } from '@/db/matches';
import type { Team } from '@/db/teams';
import { categoryLabel } from '@/db/teams';
import { formatMatchDate } from '@/lib/dates';
import type { Insight } from '@/lib/stats/analysis';
import type { StatKey } from '@/lib/stats/catalog';
import { emptyBox, type MatchStats } from '@/lib/stats/engine';
import { periodLabel } from '@/lib/stats/events';
import { matchTypeLabel } from '@/db/matches';
import { playerShortName } from '@/lib/text';
import {
  matchReportHtml,
  playerReportHtml,
  rosterHtml,
  seasonReportHtml,
  type PlayerReportData,
  type RosterReportData,
  type SeasonReportData,
  type TeamHeader,
} from './html';

/** Imagen local → data URI (en iOS el PDF no puede leer archivos locales). null si falla. */
export async function imageDataUri(uri: string | null | undefined): Promise<string | null> {
  if (!uri) return null;
  try {
    const b64 = await new File(imageUri(uri)!).base64();
    return `data:image/jpeg;base64,${b64}`;
  } catch {
    return null;
  }
}

/** Cabecera de los informes a partir del equipo */
export async function teamHeader(team: Team, seasonName?: string | null): Promise<TeamHeader> {
  return {
    name: team.name,
    color: team.color,
    subtitle: [categoryLabel(team), seasonName].filter(Boolean).join(' · '),
    logoDataUri: await imageDataUri(team.logo_path),
    coach: team.coach,
  };
}

/** Genera el PDF (A4) y abre el menú Compartir */
export async function sharePdf(html: string, title: string) {
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 });
  if (await Sharing.isAvailableAsync()) {
    await withLockPaused(() => Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: title }));
  }
}

export async function shareMatchPdf(input: {
  team: Team;
  match: Match;
  stats: MatchStats;
  squad: SquadPlayer[];
  enabled: StatKey[];
  insights: Insight[];
}) {
  const { team, match, stats, squad, enabled, insights } = input;
  const html = matchReportHtml({
    team: await teamHeader(team),
    opponent: match.opponent,
    dateText: formatMatchDate(match.date),
    isHome: match.is_home === 1,
    matchTypeText: matchTypeLabel(match.match_type),
    us: stats.us,
    them: stats.them,
    periods: stats.periodScores.map((p) => ({ label: periodLabel(p.period, match.periods), us: p.us, them: p.them })),
    players: squad.map((p) => ({ label: `${p.number} ${playerShortName(p)}`, box: stats.players[p.player_id] ?? emptyBox() })),
    opponents: Object.entries(stats.opponents).map(([n, box]) => ({ label: `#${n}`, box })),
    opponentMode: match.opponent_mode,
    enabled,
    insights,
    shots: stats.shots.filter((s) => s.team === 'us'),
    scoreFlow: stats.scoreFlow,
  });
  await sharePdf(html, `Partido contra ${match.opponent}`);
}

export async function sharePlayerPdf(data: Omit<PlayerReportData, 'team' | 'photoDataUri'> & { teamData: Team; photoUri: string | null }) {
  const { teamData, photoUri, ...rest } = data;
  const html = playerReportHtml({ ...rest, team: await teamHeader(teamData, rest.seasonName), photoDataUri: await imageDataUri(photoUri) });
  await sharePdf(html, `Ficha de ${rest.fullName}`);
}

export async function shareSeasonPdf(data: Omit<SeasonReportData, 'team'> & { teamData: Team }) {
  const { teamData, ...rest } = data;
  await sharePdf(seasonReportHtml({ ...rest, team: await teamHeader(teamData, rest.seasonName) }), `Temporada ${rest.seasonName}`);
}

export async function shareRosterPdf(data: Omit<RosterReportData, 'team'> & { teamData: Team }) {
  const { teamData, ...rest } = data;
  await sharePdf(rosterHtml({ ...rest, team: await teamHeader(teamData, rest.seasonName) }), `Plantilla ${rest.seasonName}`);
}
