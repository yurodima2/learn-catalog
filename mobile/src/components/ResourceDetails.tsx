import React, { useState } from 'react';
import {
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Resource } from '../types';

type ResourceDetailsProps = {
  resource: Resource;
  savedNote: string;
  onSave: (text: string) => void;
  onBack: () => void;
};

export default function ResourceDetails(props: ResourceDetailsProps) {
  const [draft, setDraft] = useState(props.savedNote);
  const [message, setMessage] = useState('');

  function handleSave() {
    const cleaned = draft.trim();
    if (cleaned.length === 0) {
      setMessage('Введіть текст примітки.');
      return;
    }
    if (cleaned.length > 120) {
      setMessage('Примітка задовга: скоротіть її до 120 символів.');
      return;
    }
    props.onSave(cleaned);
    setDraft(cleaned);
    setMessage('Примітку збережено до закриття застосунку.');
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Pressable
        onPress={props.onBack}
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        accessibilityRole="button"
      >
        <Text style={styles.backText}>До каталогу</Text>
      </Pressable>

      <Text style={styles.title}>{props.resource.title}</Text>
      <Text style={styles.meta}>
        Ресурс №{props.resource.id} · Тривалість: {props.resource.minutes} хв
      </Text>

      <Text style={styles.label}>Власна примітка (1–120 символів)</Text>
      <TextInput
        style={styles.input}
        value={draft}
        onChangeText={text => {
          setDraft(text);
          setMessage('');
        }}
        multiline
        accessibilityLabel="Власна примітка"
      />

      <Pressable
        onPress={handleSave}
        style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}
        accessibilityRole="button"
      >
        <Text style={styles.saveText}>Зберегти примітку</Text>
      </Pressable>

      <Text style={styles.message} accessibilityLiveRegion="polite">
        {message}
      </Text>

      <Text style={styles.saved}>
        Збережена примітка: {props.savedNote || 'Ще немає примітки'}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 24 },
  backButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: '#e4f6fa',
    marginBottom: 16,
  },
  backText: { color: '#174e45', fontSize: 16, fontWeight: '600' },
  title: { fontSize: 24, fontWeight: '700', color: '#1a1a1a', marginBottom: 8 },
  meta: { fontSize: 16, color: '#555', marginBottom: 20 },
  label: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#888',
    borderRadius: 8,
    padding: 12,
    minHeight: 100,
    fontSize: 16,
    color: '#1a1a1a',
    backgroundColor: '#fff',
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#174e45',
    minHeight: 48,
    marginTop: 12,
    justifyContent: 'center',
    borderRadius: 6,
  },
  saveText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  message: { fontSize: 16, color: '#333', marginTop: 12 },
  saved: { fontSize: 16, color: '#333', marginTop: 16 },
  pressed: { opacity: 0.75 },
});
