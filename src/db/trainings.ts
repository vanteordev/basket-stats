import type { SQLiteDatabase } from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { getSetting, setSetting } from '@/db/teams';
import { parseKit, type Kit } from '@/lib/training/equipment';
import type { PlanItem } from '@/lib/training/planner';

export type Training = {
  id: string;
  team_id: string;
  date: string;
  attendance: number;
  duration_min: number;
  drills: string; // JSON PlanItem[]
  notes: string | null;
  created_at: string;
};

export const trainingPlan = (t: Pick<Training, 'drills'>): PlanItem[] => {
  try {
    return JSON.parse(t.drills) as PlanItem[];
  } catch {
    return [];
  }
};

export async function createTraining(
  db: SQLiteDatabase,
  teamId: string,
  input: { date: string; attendance: number; durationMin: number; plan: PlanItem[]; notes: string },
) {
  const id = Crypto.randomUUID();
  await db.runAsync(
    'INSERT INTO trainings (id, team_id, date, attendance, duration_min, drills, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [id, teamId, input.date, input.attendance, input.durationMin, JSON.stringify(input.plan), input.notes.trim() || null, new Date().toISOString()],
  );
  return id;
}

export async function listTrainings(db: SQLiteDatabase, teamId: string) {
  return db.getAllAsync<Training>('SELECT * FROM trainings WHERE team_id = ? ORDER BY date DESC, created_at DESC', [teamId]);
}

export async function getTraining(db: SQLiteDatabase, id: string) {
  return db.getFirstAsync<Training>('SELECT * FROM trainings WHERE id = ?', [id]);
}

export async function deleteTraining(db: SQLiteDatabase, id: string) {
  await db.runAsync('DELETE FROM trainings WHERE id = ?', [id]);
}

// --- Material del equipo (para filtrar ejercicios) ---------------------------------

const kitKey = (teamId: string) => `training_kit:${teamId}`;

/** Material que tiene el equipo; si nunca se ha elegido, se supone que hay de todo */
export async function getKit(db: SQLiteDatabase, teamId: string): Promise<Kit> {
  return parseKit(await getSetting(db, kitKey(teamId)));
}

export async function saveKit(db: SQLiteDatabase, teamId: string, kit: Kit) {
  await setSetting(db, kitKey(teamId), JSON.stringify(kit));
}
