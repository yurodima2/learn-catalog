import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEY = 'learn-catalog:local:v3';

export type SavedData = {
  version: 1;
  favorites: Record<number, true>;
  notes: Record<number, string>;
};

export const emptySaved: SavedData = { version: 1, favorites: {}, notes: {} };

function parseId(key: string): number {
  const id = Number(key);
  if (!/^\d+$/.test(key) || !Number.isSafeInteger(id) || id <= 0) {
    throw new Error('Некоректний id у збережених даних: ' + key);
  }
  return id;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseSaved(value: unknown): SavedData {
  if (!isPlainObject(value) || value.version !== 1) {
    throw new Error('Невідома версія або структура збережених даних.');
  }
  if (!isPlainObject(value.favorites) || !isPlainObject(value.notes)) {
    throw new Error('Очікувались словники обраного та приміток.');
  }
  const favorites: Record<number, true> = {};
  for (const [key, flag] of Object.entries(value.favorites)) {
    if (flag !== true) {
      throw new Error('Значення обраного має бути true.');
    }
    favorites[parseId(key)] = true;
  }
  const notes: Record<number, string> = {};
  for (const [key, text] of Object.entries(value.notes)) {
    if (typeof text !== 'string') {
      throw new Error('Примітка має бути рядком.');
    }
    const cleaned = text.trim();
    if (cleaned.length < 1 || cleaned.length > 120) {
      throw new Error('Довжина примітки має бути 1–120 символів.');
    }
    notes[parseId(key)] = cleaned;
  }
  return { version: 1, favorites, notes };
}

export function withFavorite(
  data: SavedData,
  id: number,
  on: boolean
): SavedData {
  const favorites = { ...data.favorites };
  if (on) {
    favorites[id] = true;
  } else {
    delete favorites[id];
  }
  return { ...data, favorites };
}

export function withNote(data: SavedData, id: number, text: string): SavedData {
  const notes = { ...data.notes };
  const cleaned = text.trim();
  if (cleaned === '') {
    delete notes[id];
  } else {
    notes[id] = cleaned;
  }
  return { ...data, notes };
}

export async function readSaved(): Promise<SavedData> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    return emptySaved;
  }
  return parseSaved(JSON.parse(raw));
}

export async function writeSaved(data: SavedData): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export async function resetSaved(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
