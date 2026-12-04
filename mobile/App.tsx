import React, { useState } from 'react';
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
import { initialResources } from './src/data/resources';
import { loadCatalog } from './src/lib/api';
import config from './src/api-config.json';
import type { Resource } from './src/types';

export default function App() {
  const [resources, setResources] = useState<Resource[]>(initialResources);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasLoaded, setHasLoaded] = useState(false);
  const [studentCode, setStudentCode] = useState('');
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [favorites, setFavorites] = useState<Record<number, boolean>>({});
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});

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

  function toggleFavorite(id: number) {
    setFavorites(previous => ({
      ...previous,
      [id]: !previous[id],
    }));
  }

  function saveNote(id: number, text: string) {
    setNotes(previous => ({
      ...previous,
      [id]: text,
    }));
  }

  const term = query.trim().toLowerCase();
  const visible = resources.filter(resource =>
    resource.title.toLowerCase().includes(term)
  );
  const selected = resources.find(resource => resource.id === selectedId);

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
            savedNote={notes[selected.id] ?? ''}
            onSave={text => saveNote(selected.id, text)}
            onBack={() => setSelectedId(null)}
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
        {loading && (
          <Text style={styles.status} accessibilityLiveRegion="polite">
            Завантаження каталогу…
          </Text>
        )}
        {error !== '' && <Text style={styles.error}>{error}</Text>}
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
          extraData={favorites}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <ResourceCard
              resource={item}
              isFavorite={Boolean(favorites[item.id])}
              onToggle={() => toggleFavorite(item.id)}
              onOpen={() => setSelectedId(item.id)}
            />
          )}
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
    marginTop: 10,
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
  diagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  diagButton: {
    minHeight: 44,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: '#e4f6fa',
  },
});
