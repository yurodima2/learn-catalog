import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Resource } from '../types';

interface ResourceCardProps {
  resource: Resource;
  isFavorite: boolean;
  busy?: boolean;
  onToggle: () => void;
  onOpen: () => void;
}

export default function ResourceCard({
  resource,
  isFavorite,
  busy = false,
  onToggle,
  onOpen,
}: ResourceCardProps) {
  function handlePress() {
    console.log('Натискання перевірено');
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{resource.title}</Text>
      <Text style={styles.meta}>Ресурс №{resource.id} · Тривалість: {resource.minutes} хв</Text>

      {/* Статус обраного */}
      <Text style={styles.status}>
        Статус: {isFavorite ? 'В обраному' : 'Не в обраному'}
      </Text>

      <Pressable
        onPress={handlePress}
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
        ]}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>Перевірити кнопку</Text>
      </Pressable>

      <Pressable
        onPress={onOpen}
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
        ]}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>Відкрити деталі</Text>
      </Pressable>

      <Pressable
        onPress={onToggle}
        disabled={busy}
        style={({ pressed }) => [
          styles.favoriteButton,
          pressed && styles.buttonPressed,
        ]}
        accessibilityRole="button"
      >
        <Text style={styles.favoriteButtonText}>
          {isFavorite ? 'Прибрати з обраного' : 'Додати в обране'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    minWidth: 0,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 6,
  },
  meta: {
    fontSize: 16,
    color: '#666666',
    marginBottom: 8,
  },
  status: {
    fontSize: 15,
    fontWeight: '500',
    color: '#007AFF',
    marginTop: 4,
  },
  button: {
    backgroundColor: '#174e45',
    padding: 12,
    minHeight: 48,
    marginTop: 12,
    justifyContent: 'center',
    alignSelf: 'stretch',
    borderRadius: 6,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  favoriteButton: {
    backgroundColor: '#e4f6fa',
    padding: 12,
    minHeight: 48,
    marginTop: 8,
    justifyContent: 'center',
    alignSelf: 'stretch',
    borderRadius: 6,
  },
  favoriteButtonText: {
    color: '#174e45',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  buttonPressed: {
    opacity: 0.75,
  },
});