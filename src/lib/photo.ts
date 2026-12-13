// Takes a photo with the camera, or lets the person choose one from their phone.
// Used for product photos (admin) and delivery photos (riders).
import * as ImagePicker from 'expo-image-picker';

import { StoreError } from '@/lib/store/errors';
import type { PickedPhoto } from '@/lib/store/types';

// Null when the person closed the camera without a photo. Throws a StoreError with a sentence to show.
export async function pickPhoto(from: 'camera' | 'library', crop = false): Promise<PickedPhoto | null> {
  // The quality keeps a photo small enough for a slow connection.
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 0.5,
    ...(crop ? { allowsEditing: true, aspect: [4, 3] } : {}),
  };
  if (from === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) throw new StoreError('Allow the camera in your phone settings to take a photo.');
  }
  try {
    const result =
      from === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled) return null;
    const [asset] = result.assets;
    return { uri: asset.uri, type: asset.mimeType ?? 'image/jpeg' };
  } catch {
    throw new StoreError('We could not open the photo. Try another one.');
  }
}
