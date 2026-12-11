import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppBar, Button, Card, Screen, Txt } from '@/components/ui/kit';

const steps = [
  { title: 'Wait a moment', body: 'SMS can take up to two minutes to arrive.' },
  { title: 'Check the number', body: 'Make sure the mobile number you entered is correct.' },
  { title: 'Check signal', body: 'Move to a place with mobile signal and try again.' },
];

export default function CodeNotReceivedScreen() {
  const router = useRouter();

  return (
    <Screen scroll>
      <AppBar title="Code not received" />

      <Txt variant="h1">Check these first</Txt>

      {steps.map((step, index) => (
        <Card key={step.title} style={styles.step}>
          <Txt variant="label">
            {index + 1}. {step.title}
          </Txt>
          <Txt variant="small" tone="muted">
            {step.body}
          </Txt>
        </Card>
      ))}

      <Button label="Try sending again" onPress={() => router.back()} />
      <Button label="Change number" variant="ghost" onPress={() => router.back()} />

      <Txt variant="small" tone="muted">
        Lost this number? Call the store with your name and your last order number. The store will
        help you update your account.
      </Txt>

      <Card>
        <Txt variant="label">Number from the store</Txt>
        <Txt variant="body" tone="primary">
          +977 01-XXXXXXX
        </Txt>
        <Txt variant="caption" tone="muted">
          Replace with the store phone number supplied by the client.
        </Txt>
      </Card>
      <View />
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: { gap: 4 },
});
