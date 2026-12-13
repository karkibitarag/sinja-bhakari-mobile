// Push notifications: the messages that arrive while the app is closed.
// (The list and the bell inside the app work without this. See src/components/notices.tsx.)
//
// What has to be in place, all explained in docs/BACKEND.md:
//   * a development or store build. Expo Go cannot receive push messages
//   * an Expo project id in app.json, made by "eas init"
//   * the "push" server function, which sends the messages
// When one is missing, the functions here quietly do nothing.
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

import { db, isLive } from '@/lib/supabase';

const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
const possible = isLive && !!projectId && Device.isDevice && !isRunningInExpoGo();

// Loaded only where it can work: in Expo Go just opening this library shows an error.
const library = () => import('expo-notifications');

// The address of this phone, once the server knows it.
let token: string | null = null;

// Asks for permission the first time, then tells the server to send this person's messages here.
export async function startPush(language: 'en' | 'ne'): Promise<void> {
  if (!possible) return;
  try {
    const Notifications = await library();
    // With the app open, the message inside the app is enough.
    Notifications.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
    });
    // Android asks for permission only after a channel exists. The push function sends to the same name.
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('orders', {
        name: 'Orders',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    const now = await Notifications.getPermissionsAsync();
    const allowed = now.granted || (now.canAskAgain && (await Notifications.requestPermissionsAsync()).granted);
    if (!allowed) return;
    const address = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    const { error } = await db().rpc('save_push_token', { p_token: address, p_language: language });
    if (!error) token = address;
  } catch {
    // No connection, or push is not set up for this build. It is tried again when the app opens.
  }
}

// Before signing out: the next person on this phone must not get these messages.
export async function stopPush(): Promise<void> {
  if (!token) return;
  const address = token;
  token = null;
  // Never hold up signing out because of a bad connection.
  const wait = new Promise((done) => setTimeout(done, 3000));
  await Promise.race([db().rpc('drop_push_token', { p_token: address }), wait]);
}

// Calls `open` with the order number when someone taps a message, also when that tap started the app.
export function onPushTap(open: (orderNo: string | null) => void): () => void {
  if (!possible) return () => {};
  let stop = () => {};
  let closed = false;
  void library().then((Notifications) => {
    if (closed) return;
    const go = (order: unknown) => open(typeof order === 'string' ? order : null);
    const first = Notifications.getLastNotificationResponse();
    if (first) {
      Notifications.clearLastNotificationResponse();
      go(first.notification.request.content.data?.order);
    }
    const listener = Notifications.addNotificationResponseReceivedListener((r) => {
      Notifications.clearLastNotificationResponse();
      go(r.notification.request.content.data?.order);
    });
    stop = () => listener.remove();
  });
  return () => {
    closed = true;
    stop();
  };
}
