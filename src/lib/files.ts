import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Linking, Platform } from 'react-native';

export interface PickedFile {
  name: string;
  uri: string;
  size?: number;
}

/** Max size kept inside the browser storage on web (as a data URL) */
const WEB_MAX_BYTES = 1.5 * 1024 * 1024;

function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Lets the user pick a CV file and stores a durable copy:
 * - native: copied into the app's document directory
 * - web: kept as a data URL (up to ~1.5 MB) so it survives reloads
 */
export async function pickAndStoreCV(): Promise<PickedFile | { error: string } | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.oasis.opendocument.text',
    ],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (res.canceled || !res.assets?.[0]) return null;
  const asset = res.assets[0];

  if (Platform.OS === 'web') {
    const blob = asset.file ?? (await (await fetch(asset.uri)).blob());
    if (blob.size > WEB_MAX_BYTES) {
      return { error: 'El archivo supera 1,5 MB. En la versión web guardá el nombre y agregá un link (Drive, Dropbox…).' };
    }
    return { name: asset.name, uri: await blobToDataURL(blob), size: blob.size };
  }

  const dir = new Directory(Paths.document, 'cvs');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const safeName = `${Date.now()}-${asset.name.replace(/[^\w.\-]+/g, '_')}`;
  const dest = new File(dir, safeName);
  await new File(asset.uri).copy(dest);
  return { name: asset.name, uri: dest.uri, size: asset.size };
}

export async function openStoredFile(uri: string, name = 'archivo') {
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = uri;
    a.download = name;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri);
  } else {
    await Linking.openURL(uri);
  }
}

/** Saves text content as a downloadable / shareable file */
export async function exportTextFile(fileName: string, content: string, mimeType: string) {
  if (Platform.OS === 'web') {
    const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return;
  }
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: fileName });
}

/** Lets the user pick a text file (CSV / JSON) and returns its content */
export async function pickTextFile(types: string[]): Promise<string | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: types, copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.[0]) return null;
  const asset = res.assets[0];
  if (Platform.OS === 'web') {
    const blob = asset.file ?? (await (await fetch(asset.uri)).blob());
    return await blob.text();
  }
  return await new File(asset.uri).text();
}
