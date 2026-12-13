// Browsers do not get push messages from Expo. The bell inside the app still works there.
export async function startPush(_language: 'en' | 'ne'): Promise<void> {}
export async function stopPush(): Promise<void> {}
export function onPushTap(_open: (orderNo: string | null) => void): () => void {
  return () => {};
}
