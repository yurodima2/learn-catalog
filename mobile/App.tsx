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
import { resources } from './src/data/resources';

export default function App() {
  const [favorites, setFavorites] = useState<Record<number, boolean>>({});
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});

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
              За цим запитом нічого не знайдено. Змініть текст пошуку або
              натисніть «Очистити пошук», щоб побачити всі ресурси.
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
});
