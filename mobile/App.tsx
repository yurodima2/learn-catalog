import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  FlatList,
  Pressable,
  TextInput,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import ResourceCard from './src/components/ResourceCard';
import ResourceDetails from './src/components/ResourceDetails';
import CompareScreen from './src/components/CompareScreen';
import { initialResources } from './src/data/resources';
import { loadCatalog } from './src/lib/api';
import {
  emptySaved,
  readSaved,
  resetSaved,
  SavedData,
  withFavorite,
  withNote,
  writeSaved,
} from './src/lib/storage';
import { ConflictError, fetchState, pushState } from './src/lib/sync';
import config from './src/api-config.json';
import type { Resource } from './src/types';

type Screen = 'catalog' | 'favorites' | 'compare';

function hasContent(data: SavedData) {
  return (
    Object.keys(data.favorites).length > 0 ||
    Object.keys(data.notes).length > 0
  );
}

export default function App() {
  const [resources, setResources] = useState<Resource[]>(initialResources);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasLoaded, setHasLoaded] = useState(false);
  const [studentCode, setStudentCode] = useState('');
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [screen, setScreen] = useState<Screen>('catalog');

  const [saved, setSaved] = useState<SavedData>(emptySaved);
  const [storageState, setStorageState] = useState<
    'loading' | 'ready' | 'error'
  >('loading');
  const [storageError, setStorageError] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [syncStatus, setSyncStatus] = useState('');

  const busyRef = useRef(false);
  const revisionRef = useRef(0);
  const syncChain = useRef<Promise<void>>(Promise.resolve());
  const savedRef = useRef<SavedData>(emptySaved);

  const loadSavedData = useCallback(async () => {
    setStorageState('loading');
    setStorageError('');
    try {
      const data = await readSaved();
      savedRef.current = data;
      setSaved(data);
      setStorageState('ready');
    } catch (cause) {
      setStorageError(
        cause instanceof Error ? cause.message : 'Не вдалося прочитати дані.'
      );
      setStorageState('error');
    }
  }, []);

  useEffect(() => {
    loadSavedData();
  }, [loadSavedData]);

  async function resetLocal() {
    await resetSaved();
    await loadSavedData();
  }

  async function syncUp(code: string, data: SavedData) {
    try {
      setSyncStatus('Синхронізація…');
      let state;
      try {
        state = await pushState(code, revisionRef.current, data);
      } catch (cause) {
        if (!(cause instanceof ConflictError)) {
          throw cause;
        }
        const remote = await fetchState(code);
        state = await pushState(code, remote.revision, data);
      }
      revisionRef.current = state.revision;
      setSyncStatus('Синхронізовано');
    } catch (cause) {
      setSyncStatus(
        'Збережено на пристрої, але не синхронізовано (' +
          (cause instanceof Error ? cause.message : 'помилка') +
          ').'
      );
    }
  }

  async function commit(next: SavedData) {
    if (busyRef.current) {
      throw new Error('Зачекайте завершення попереднього запису.');
    }
    busyRef.current = true;
    setBusy(true);
    try {
      await writeSaved(next);
      savedRef.current = next;
      setSaved(next);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
    const code = studentCode.trim();
    if (code) {
      syncChain.current = syncChain.current.then(() => syncUp(code, next));
    }
  }

  async function toggleFavorite(id: number) {
    setActionError('');
    try {
      await commit(withFavorite(savedRef.current, id, !savedRef.current.favorites[id]));
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : 'Не вдалося зберегти обране.'
      );
    }
  }

  async function saveNote(id: number, text: string) {
    await commit(withNote(savedRef.current, id, text));
  }

  async function refresh(url: string = config.success, timeoutMs = 8000) {
    setLoading(true);
    setError('');
    try {
      const next = await loadCatalog(url, studentCode, timeoutMs);
      setResources(next);
      setHasLoaded(true);
    } catch (cause) {
      const message =
        cause instanceof Error && cause.name === 'AbortError'
          ? 'Час очікування відповіді минув'
          : cause instanceof Error
            ? cause.message
            : 'Запит не вдався';
      setError(
        message +
          '. Показано ' +
          (hasLoaded ? 'останній завантажений каталог.' : 'локальні дані.')
      );
    } finally {
      setLoading(false);
    }
  }

  async function login() {
    const code = studentCode.trim();
    setError('');
    try {
      const remote = await fetchState(code);
      revisionRef.current = remote.revision;
      if (hasContent(remote.data)) {
        await writeSaved(remote.data);
        savedRef.current = remote.data;
        setSaved(remote.data);
        setSyncStatus('Синхронізовано');
      } else if (hasContent(savedRef.current)) {
        syncChain.current = syncChain.current.then(() =>
          syncUp(code, savedRef.current)
        );
      } else {
        setSyncStatus('Синхронізовано');
      }
    } catch (cause) {
      setSyncStatus(
        'Не вдалося прочитати стан із сервера (' +
          (cause instanceof Error ? cause.message : 'помилка') +
          '). Працюємо з даними пристрою.'
      );
    }
    await refresh();
  }

  const term = query.trim().toLowerCase();
  const visible = resources.filter(resource =>
    resource.title.toLowerCase().includes(term)
  );
  const selected = resources.find(resource => resource.id === selectedId);

  if (storageState !== 'ready') {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.screen}>
          <Text style={styles.heading}>Мій каталог навчання</Text>
          {storageState === 'loading' ? (
            <Text style={styles.status} accessibilityLiveRegion="polite">
              Відновлюємо дані…
            </Text>
          ) : (
            <View>
              <Text style={styles.error}>
                Не вдалося прочитати збережені дані: {storageError} Запис на
                пристрої не змінено.
              </Text>
              <Pressable
                onPress={loadSavedData}
                style={styles.refreshButton}
                accessibilityRole="button"
              >
                <Text style={styles.refreshText}>Повторити читання</Text>
              </Pressable>
              <Pressable
                onPress={resetLocal}
                style={styles.diagToggle}
                accessibilityRole="button"
              >
                <Text style={styles.clearText}>
                  Скинути локальні дані (лише ключ цього застосунку)
                </Text>
              </Pressable>
            </View>
          )}
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  if (selectedId !== null) {
    if (!selected) {
      return (
        <SafeAreaProvider>
          <SafeAreaView style={styles.screen}>
            <Text style={styles.heading}>Ресурс не знайдено</Text>
            <Pressable
              onPress={() => setSelectedId(null)}
              style={styles.clearButton}
              accessibilityRole="button"
            >
              <Text style={styles.clearText}>До каталогу</Text>
            </Pressable>
          </SafeAreaView>
        </SafeAreaProvider>
      );
    }
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.screen}>
          <ResourceDetails
            key={selected.id}
            resource={selected}
            savedNote={saved.notes[selected.id] ?? ''}
            busy={busy}
            syncStatus={syncStatus}
            onSave={text => saveNote(selected.id, text)}
            onBack={() => setSelectedId(null)}
          />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  const favoriteIds = Object.keys(saved.favorites).map(Number);
  const favoriteResources = resources.filter(r => saved.favorites[r.id]);
  const unavailableIds = favoriteIds.filter(
    id => !resources.some(r => r.id === id)
  );

  const renderCard = ({ item }: { item: Resource }) => (
    <ResourceCard
      resource={item}
      isFavorite={Boolean(saved.favorites[item.id])}
      busy={busy}
      onToggle={() => toggleFavorite(item.id)}
      onOpen={() => setSelectedId(item.id)}
    />
  );

  if (screen === 'compare') {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.screen}>
          <CompareScreen resources={resources} onBack={() => setScreen('catalog')} />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  if (screen === 'favorites') {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.screen}>
          <Text style={styles.heading}>Обране</Text>
          <Pressable
            onPress={() => setScreen('catalog')}
            style={styles.clearButton}
            accessibilityRole="button"
          >
            <Text style={styles.clearText}>До каталогу</Text>
          </Pressable>
          {actionError !== '' && <Text style={styles.error}>{actionError}</Text>}
          {unavailableIds.map(id => (
            <Text key={id} style={styles.hint}>
              Ресурс №{id} зараз недоступний у каталозі (позначку збережено).
            </Text>
          ))}
          <FlatList
            style={styles.list}
            data={favoriteResources}
            extraData={saved}
            keyExtractor={item => String(item.id)}
            contentContainerStyle={styles.listContent}
            renderItem={renderCard}
            ListEmptyComponent={
              <Text style={styles.empty}>
                В обраному поки нічого немає. Відкрийте каталог і натисніть
                «Додати в обране» біля потрібного ресурсу.
              </Text>
            }
          />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <View style={styles.header}>
          <Image
            source={require('./assets/resource.png')}
            style={styles.image}
            resizeMode="contain"
            accessibilityLabel="Навчальний ресурс"
          />
          <Text style={styles.heading}>Мій каталог навчання</Text>
        </View>

        <Text style={styles.label}>Індивідуальний код доступу</Text>
        <TextInput
          style={styles.input}
          value={studentCode}
          onChangeText={setStudentCode}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="Індивідуальний код доступу"
          placeholder="Код видає викладач"
        />
        {!studentCode.trim() && (
          <Text style={styles.hint}>
            Без коду доступна лише локальна перевірка. Код видає викладач.
          </Text>
        )}
        <View style={styles.diagRow}>
          <Pressable
            onPress={login}
            disabled={loading || !studentCode.trim()}
            style={({ pressed }) => [
              styles.refreshButton,
              (loading || !studentCode.trim()) && styles.disabled,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.refreshText}>Увійти</Text>
          </Pressable>
          <Pressable
            onPress={() => refresh()}
            disabled={loading || !studentCode.trim()}
            style={({ pressed }) => [
              styles.refreshButton,
              (loading || !studentCode.trim()) && styles.disabled,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.refreshText}>Оновити каталог</Text>
          </Pressable>
          <Pressable
            onPress={() => setScreen('favorites')}
            style={styles.diagButton}
            accessibilityRole="button"
          >
            <Text style={styles.clearText}>Обране ({favoriteIds.length})</Text>
          </Pressable>
          <Pressable
            onPress={() => setScreen('compare')}
            style={styles.diagButton}
            accessibilityRole="button"
          >
            <Text style={styles.clearText}>Порівняти</Text>
          </Pressable>
        </View>
        {loading && (
          <Text style={styles.status} accessibilityLiveRegion="polite">
            Завантаження каталогу…
          </Text>
        )}
        {error !== '' && <Text style={styles.error}>{error}</Text>}
        {actionError !== '' && <Text style={styles.error}>{actionError}</Text>}
        {syncStatus !== '' && (
          <Text style={styles.status} accessibilityLiveRegion="polite">
            {syncStatus}
          </Text>
        )}
        <Text style={styles.hint}>
          {hasLoaded
            ? 'Дані: серверний каталог.'
            : 'Дані: локальна перевірка (запасний масив).'}
        </Text>

        <Pressable
          onPress={() => setShowDiagnostics(value => !value)}
          style={styles.diagToggle}
          accessibilityRole="button"
        >
          <Text style={styles.clearText}>
            {showDiagnostics ? 'Сховати діагностику' : 'Діагностика'}
          </Text>
        </Pressable>
        {showDiagnostics && (
          <View style={styles.diagRow}>
            {(
              [
                ['empty', () => refresh(config.empty)],
                ['invalid', () => refresh(config.invalid)],
                ['error', () => refresh(config.error)],
                ['slow 500мс', () => refresh(config.slow, 500)],
              ] as [string, () => void][]
            ).map(([label, action]) => (
              <Pressable
                key={label}
                onPress={action}
                disabled={loading || !studentCode.trim()}
                style={styles.diagButton}
                accessibilityRole="button"
              >
                <Text style={styles.clearText}>{label}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <Text style={styles.label}>Пошук за назвою</Text>
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          accessibilityLabel="Пошук за назвою"
          placeholder="Введіть частину назви"
        />

        <View style={styles.summary}>
          <Text style={styles.count}>Знайдено: {visible.length}</Text>
          <Pressable
            onPress={() => setQuery('')}
            style={({ pressed }) => [
              styles.clearButton,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.clearText}>Очистити пошук</Text>
          </Pressable>
        </View>

        <FlatList
          style={styles.list}
          data={visible}
          extraData={saved}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.listContent}
          renderItem={renderCard}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {resources.length === 0
                ? 'Каталог порожній: сервер повернув 0 ресурсів. Спробуйте оновити пізніше.'
                : 'За цим запитом нічого не знайдено. Змініть текст пошуку або натисніть «Очистити пошук», щоб побачити всі ресурси.'}
            </Text>
          }
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  heading: {
    flex: 1,
    fontSize: 26,
    fontWeight: '700',
    color: '#333',
  },
  image: {
    width: 64,
    height: 64,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#888',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#1a1a1a',
    backgroundColor: '#fff',
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 12,
    gap: 12,
  },
  count: {
    fontSize: 16,
    color: '#333',
  },
  clearButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    borderRadius: 6,
    backgroundColor: '#e4f6fa',
  },
  clearText: {
    color: '#174e45',
    fontSize: 16,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.75,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: 12,
    paddingBottom: 20,
  },
  empty: {
    fontSize: 16,
    color: '#444',
    padding: 16,
  },
  hint: { fontSize: 14, color: '#555', marginTop: 6 },
  status: { fontSize: 16, color: '#174e45', marginTop: 8 },
  error: { fontSize: 16, color: '#8a1c1c', marginTop: 8, fontWeight: '600' },
  refreshButton: {
    backgroundColor: '#174e45',
    minHeight: 48,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
  },
  refreshText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  disabled: { opacity: 0.4 },
  diagToggle: {
    minHeight: 44,
    marginTop: 10,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  diagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  diagButton: {
    minHeight: 44,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: '#e4f6fa',
  },
});
