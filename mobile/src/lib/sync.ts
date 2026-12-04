import config from '../api-config.json';
import { parseSaved, SavedData } from './storage';

export type RemoteState = { revision: number; data: SavedData };

function headers(studentCode: string): Record<string, string> {
  return {
    'X-Student-Code': studentCode.trim(),
    'Content-Type': 'application/json',
  };
}

function toRemote(value: unknown): RemoteState {
  const r = value as Record<string, unknown>;
  if (typeof r !== 'object' || r === null || typeof r.revision !== 'number') {
    throw new Error('Неправильна відповідь сервера.');
  }
  const data = parseSaved({
    version: r.version,
    favorites: r.favorites,
    notes: r.notes,
  });
  return { revision: r.revision, data };
}

export async function fetchState(studentCode: string): Promise<RemoteState> {
  const response = await fetch(config.state, { headers: headers(studentCode) });
  if (!response.ok) {
    throw new Error('HTTP ' + response.status);
  }
  return toRemote(await response.json());
}

export class ConflictError extends Error {}

export async function pushState(
  studentCode: string,
  revision: number,
  data: SavedData
): Promise<RemoteState> {
  const response = await fetch(config.state, {
    method: 'PUT',
    headers: headers(studentCode),
    body: JSON.stringify({ revision, data }),
  });
  if (response.status === 409) {
    throw new ConflictError('HTTP 409');
  }
  if (!response.ok) {
    throw new Error('HTTP ' + response.status);
  }
  return toRemote(await response.json());
}
