import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Resource } from '../types';
import { compareResources } from '../lib/compare';

type Props = { resources: Resource[]; onBack: () => void };

function Picker({
  label,
  resources,
  value,
  onChange,
}: {
  label: string;
  resources: Resource[];
  value: number | null;
  onChange: (id: number) => void;
}) {
  return (
    <View style={styles.picker}>
      <Text style={styles.label}>{label}</Text>
      {resources.map(r => (
        <Pressable
          key={r.id}
          onPress={() => onChange(r.id)}
          accessibilityRole="button"
          accessibilityState={{ selected: value === r.id }}
          style={[styles.option, value === r.id && styles.optionOn]}
        >
          <Text style={styles.optionText}>
            {value === r.id ? '✓ ' : ''}
            {r.title} ({r.minutes} хв)
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function CompareScreen({ resources, onBack }: Props) {
  const [firstId, setFirstId] = useState<number | null>(null);
  const [secondId, setSecondId] = useState<number | null>(null);
  const first = resources.find(r => r.id === firstId);
  const second = resources.find(r => r.id === secondId);
  const result = first && second && first.id !== second.id ? compareResources(first, second) : null;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Порівняти</Text>
      <Pressable onPress={onBack} style={styles.back} accessibilityRole="button">
        <Text style={styles.backText}>До каталогу</Text>
      </Pressable>
      <Picker label="Перший ресурс" resources={resources} value={firstId} onChange={setFirstId} />
      <Picker label="Другий ресурс" resources={resources} value={secondId} onChange={setSecondId} />
      {result ? (
        <View testID="compare-result" accessibilityLiveRegion="polite">
          <Text style={styles.text}>
            {result.first.title}: {result.first.minutes} хв
          </Text>
          <Text style={styles.text}>
            {result.second.title}: {result.second.minutes} хв
          </Text>
          <Text style={styles.text}>Різниця: {result.diff} хв</Text>
        </View>
      ) : (
        <Text style={styles.text} accessibilityLiveRegion="polite">
          Виберіть два різні ресурси
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 12 },
  heading: { fontSize: 26, fontWeight: '700', color: '#333' },
  back: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    borderRadius: 6,
    backgroundColor: '#e4f6fa',
  },
  backText: { color: '#174e45', fontSize: 16, fontWeight: '600' },
  picker: { gap: 6 },
  label: { fontSize: 16, fontWeight: '600', color: '#333' },
  option: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#888',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  optionOn: { backgroundColor: '#d7f0e6', borderColor: '#174e45' },
  optionText: { fontSize: 16, color: '#1a1a1a' },
  text: { fontSize: 18, color: '#1a1a1a', marginTop: 4 },
});
