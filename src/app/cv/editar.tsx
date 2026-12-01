import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, ChipSelect, confirmAction, Field, Muted, notify, Row, Screen } from '@/components/ui';
import { Colors, Radius } from '@/constants/theme';
import { pickAndStoreCV } from '@/lib/files';
import { useStore } from '@/store/useStore';

const LANGS = ['Español', 'Inglés', 'Portugués', 'Bilingüe'];

export default function EditCV() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useStore((s) => s.cvs.find((c) => c.id === id));
  const usedIn = useStore((s) => s.applications.filter((a) => a.cvId === id).length);
  const { addCV, updateCV, deleteCV } = useStore.getState();

  const [name, setName] = useState(existing?.name ?? '');
  const [targetRole, setTargetRole] = useState(existing?.targetRole ?? '');
  const [language, setLanguage] = useState<string | undefined>(existing?.language ?? 'Español');
  const [link, setLink] = useState(existing?.link ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [file, setFile] = useState<{ name?: string; uri?: string }>({ name: existing?.fileName, uri: existing?.fileUri });
  const [error, setError] = useState<string>();

  const attach = async () => {
    try {
      const res = await pickAndStoreCV();
      if (!res) return;
      if ('error' in res) {
        notify('Archivo muy grande', res.error);
        return;
      }
      setFile({ name: res.name, uri: res.uri });
      if (!name) setName(res.name.replace(/\.[^.]+$/, ''));
    } catch (e) {
      notify('No se pudo adjuntar el archivo', String(e));
    }
  };

  const save = () => {
    if (!name.trim()) {
      setError('Poné un nombre para identificar esta versión');
      return;
    }
    const data = {
      name: name.trim(),
      targetRole: targetRole.trim() || undefined,
      language,
      link: link.trim() || undefined,
      notes: notes.trim() || undefined,
      fileName: file.name,
      fileUri: file.uri,
    };
    if (existing) updateCV(existing.id, data);
    else addCV(data);
    router.back();
  };

  const remove = () =>
    existing &&
    confirmAction(
      'Eliminar CV',
      usedIn ? `Este CV está asociado a ${usedIn} postulación(es). Se quitará la asociación.` : '¿Eliminar esta versión de CV?',
      () => {
        deleteCV(existing.id);
        router.back();
      },
    );

  return (
    <Screen style={{ maxWidth: 720 }}>
      <Stack.Screen options={{ title: existing ? 'Editar CV' : 'Nuevo CV' }} />
      <Card>
        <Field label="Nombre de la versión *" placeholder="Ej: CV CRA – Español 2026" value={name} onChangeText={setName} error={error} />
        <Field label="Rol objetivo" placeholder="Ej: CRA / Monitor" value={targetRole} onChangeText={setTargetRole} />
        <ChipSelect<string> label="Idioma" value={language} onChange={setLanguage} allowEmpty options={LANGS.map((l) => ({ value: l, label: l }))} />
      </Card>
      <Card>
        <Body style={{ fontFamily: 'OpenSans_600SemiBold' }}>Archivo</Body>
        {file.name ? (
          <Row style={{ backgroundColor: Colors.surfaceAlt, padding: 12, borderRadius: Radius.md }}>
            <Ionicons name="document-attach" size={22} color={Colors.primary} />
            <Body style={{ flex: 1 }} numberOfLines={1}>
              {file.name}
            </Body>
            <Button small variant="ghost" title="Quitar" onPress={() => setFile({})} />
          </Row>
        ) : (
          <Muted>Adjuntá el PDF o Word que enviaste (se guarda en este dispositivo).</Muted>
        )}
        <Button title={file.name ? 'Reemplazar archivo' : 'Adjuntar archivo'} icon="attach" variant="outline" onPress={attach} style={{ alignSelf: 'flex-start' }} />
        <Field
          label="…o link (Google Drive, Canva, Dropbox)"
          placeholder="https://"
          value={link}
          onChangeText={setLink}
          autoCapitalize="none"
          keyboardType="url"
        />
        <Field label="Notas" multiline placeholder="Qué cambia en esta versión, palabras clave usadas…" value={notes} onChangeText={setNotes} />
      </Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <View>{existing ? <Button title="Eliminar" icon="trash-outline" variant="danger" onPress={remove} /> : null}</View>
        <Row>
          <Button title="Cancelar" variant="outline" onPress={() => router.back()} />
          <Button title="Guardar" icon="checkmark" onPress={save} />
        </Row>
      </Row>
    </Screen>
  );
}
