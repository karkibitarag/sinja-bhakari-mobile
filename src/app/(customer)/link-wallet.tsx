import { useState } from 'react';
import { useRouter } from 'expo-router';

import { AppBar, Button, Field, Screen, Txt } from '@/components/ui/kit';

export default function LinkWalletScreen() {
  const router = useRouter();
  const [number, setNumber] = useState('');

  return (
    <Screen scroll>
      <AppBar title="Link eSewa" />

      <Txt variant="h1">Use your eSewa number</Txt>
      <Txt variant="small" tone="muted">
        We send a one-time code to your eSewa number to link it. You will not need to link it again.
      </Txt>

      <Field
        label="eSewa mobile number"
        placeholder="98XXXXXXXX"
        keyboardType="phone-pad"
        maxLength={10}
        value={number}
        onChangeText={setNumber}
      />

      <Button label="Send code" disabled={number.length < 10} onPress={() => router.back()} />
    </Screen>
  );
}
