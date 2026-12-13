import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppBar, Button, Card, Screen, Txt } from '@/components/ui/kit';
import { STORE_PHONE } from '@/constants/store';

// Help when the sign-in code does not arrive, by SMS or by email.

const phoneSteps = [
  { title: 'Wait a moment', body: 'SMS can take up to two minutes to arrive.' },
  { title: 'Check the number', body: 'Make sure the mobile number you entered is correct.' },
  { title: 'Check signal', body: 'Move to a place with mobile signal and try again.' },
];

const gmailSteps = [
  { title: 'Wait a moment', body: 'An email can take up to two minutes to arrive.' },
  { title: 'Check the address', body: 'Make sure the Gmail address you entered is correct.' },
  { title: 'Check spam', body: 'Look in the Spam and Promotions folders in Gmail.' },
];

export default function CodeNotReceivedScreen() {
  const router = useRouter();
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const steps = email ? gmailSteps : phoneSteps;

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
      <Button label={email ? 'Change Gmail address' : 'Change number'}
        variant="ghost"
        onPress={() => router.dismissTo('/sign-in')}
      />

      <Txt variant="small" tone="muted">
        {email
          ? 'Cannot open this Gmail? Call the store with your name and your last order number. The store will help you update your account.'
          : 'Lost this number? Call the store with your name and your last order number. The store will help you update your account.'}
      </Txt>

      <Card>
        <Txt variant="label">Number from the store</Txt>
        <Txt variant="body" tone="primary">
          {STORE_PHONE}
        </Txt>
      </Card>
      <View />
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: { gap: 4 },
});
