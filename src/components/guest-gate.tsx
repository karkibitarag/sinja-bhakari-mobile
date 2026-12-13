import type { PropsWithChildren } from 'react';
import { useRouter } from 'expo-router';

import { Button, Screen, Txt } from '@/components/ui/kit';
import { useSession } from '@/lib/session';

// Shows a sign-in prompt instead of the screen while the customer is browsing as a guest.
export function GuestGate({ title, message, children }: PropsWithChildren<{ title: string; message: string }>) {
  const router = useRouter();
  const { role } = useSession();

  if (role !== 'guest') return <>{children}</>;

  return (
    <Screen>
      <Txt variant="h1">{title}</Txt>
      <Txt variant="small" tone="muted">
        {message}
      </Txt>
      <Button label="signin.title" onPress={() => router.push('/sign-in')} />
    </Screen>
  );
}
