import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Card, Row, Txt, Button, useTokens } from '@/components/ui/kit';
import { useSession } from '@/lib/session';

export default function AccountScreen() {
  const router = useRouter();
  const t = useTokens();
  const { signOut } = useSession();

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <Txt variant="h1">Account</Txt>

      <Row>
        <View style={[styles.avatar, { backgroundColor: t.primary }]}>
          <Txt variant="label" tone="onPrimary">
            SG
          </Txt>
        </View>
        <View style={styles.grow}>
          <Txt variant="h2">Sita Gurung</Txt>
          <Txt variant="small" tone="muted">
            +977 98XXXXXXXX
          </Txt>
        </View>
      </Row>

      <Card>
        <Row>
          <Txt variant="label">Delivery address</Txt>
          <Pressable accessibilityRole="button">
            <Txt variant="label" tone="primary">
              Edit
            </Txt>
          </Pressable>
        </Row>
        <Txt variant="small">Ward 10, Kohalpur, Banke</Txt>
        <Txt variant="caption" tone="muted">
          Gate is blue. Call on arrival.
        </Txt>
      </Card>

      <Card style={styles.list}>
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/orders')} style={styles.item}>
          <Txt variant="body">My orders</Txt>
          <Txt variant="body" tone="muted">
            ›
          </Txt>
        </Pressable>
        <View style={[styles.divider, { backgroundColor: t.border }]} />
        <View style={styles.item}>
          <Txt variant="body">Language</Txt>
          <Txt variant="small" tone="muted">
            English
          </Txt>
        </View>
        <View style={[styles.divider, { backgroundColor: t.border }]} />
        <View style={styles.item}>
          <Txt variant="body">Notifications</Txt>
          <Txt variant="small" tone="muted">
            On
          </Txt>
        </View>
        <View style={[styles.divider, { backgroundColor: t.border }]} />
        <Pressable accessibilityRole="button" style={styles.item}>
          <Txt variant="body">Help and contact</Txt>
          <Txt variant="body" tone="muted">
            ›
          </Txt>
        </Pressable>
      </Card>

      <Button label="Sign out" variant="danger" onPress={signOut} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, gap: 16 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  list: { padding: 0, gap: 0 },
  item: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  divider: { height: StyleSheet.hairlineWidth },
});
