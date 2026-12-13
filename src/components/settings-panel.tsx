// Settings shared by the staff and admin screens, laid out as in the Settings design:
// language, appearance, notification switches, help and contact, then sign out.
import { Linking, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { LanguageSwitch } from '@/components/language-switch';
import { AppBar, Button, Card, Segmented, Txt, useTokens } from '@/components/ui/kit';
import { STORE_PHONE } from '@/constants/store';
import { useAppearance } from '@/lib/appearance';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';
import { useSession } from '@/lib/session';

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Card style={styles.section}>
      <Txt variant="caption" tone="muted" style={styles.sectionLabel}>
        {label}
      </Txt>
      {children}
    </Card>
  );
}

export function SettingsPanel({ title, showBack = false }: { title: string; showBack?: boolean }) {
  const t = useTokens();
  const { t: tr } = useLanguage();
  const { mode, setMode } = useAppearance();
  const { signOut } = useSession();
  // Saved with the account, so the choice is the same on every phone this person uses.
  const { noticeChoice: choice, setNoticeChoice } = useOperations();

  const alertRow = (title: string, detail: string, value: boolean, set: (v: boolean) => void) => (
    <View style={styles.alertRow}>
      <View style={styles.alertText}>
        <Txt variant="label">{title}</Txt>
        <Txt variant="small" tone="muted">
          {detail}
        </Txt>
      </View>
      <Switch
        accessibilityLabel={tr(title)}
        value={value}
        onValueChange={set}
        trackColor={{ false: t.backgroundSelected, true: t.primary }}
        thumbColor={t.onPrimary}
      />
    </View>
  );

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={[styles.content, showBack && styles.underBar]}>
      <View>
        {showBack ? <AppBar title={title} /> : <Txt variant="h1">{title}</Txt>}
        <Txt variant="small" tone="muted">
          {tr('Preferences for this store app')}
        </Txt>
      </View>

      <Section label={tr('Language')}>
        <LanguageSwitch />
      </Section>

      <Section label={tr('Appearance')}>
        <Segmented<'light' | 'dark'>
          value={mode}
          options={[
            { label: tr('Light'), value: 'light' },
            { label: tr('Dark'), value: 'dark' },
          ]}
          onChange={setMode}
        />
      </Section>

      <Section label={tr('Notifications')}>
        {alertRow('New orders', tr('When a customer orders or pays online'), choice.orders, (orders) =>
          setNoticeChoice({ ...choice, orders }),
        )}
        <View style={[styles.divider, { backgroundColor: t.border }]} />
        {alertRow('Low stock', tr('When an item falls below its minimum'), choice.stock, (stock) =>
          setNoticeChoice({ ...choice, stock }),
        )}
        <View style={[styles.divider, { backgroundColor: t.border }]} />
        {alertRow('Delivery updates', tr('When an order is delivered, or could not be'), choice.deliveries, (deliveries) =>
          setNoticeChoice({ ...choice, deliveries }),
        )}
        <Txt variant="caption" tone="muted">
          {tr('They show in the app and, when it is closed, on your phone.')}
        </Txt>
      </Section>

      <Section label={tr('Help and contact')}>
        <View style={styles.phoneRow}>
          <View style={styles.phoneText}>
            <Txt variant="small" tone="muted">
              {tr('Store phone')}
            </Txt>
            <Txt variant="h2">{STORE_PHONE}</Txt>
          </View>
          <Button
            label={tr('Call store')}
            style={styles.callButton}
            onPress={() => Linking.openURL(`tel:${STORE_PHONE.replace(/[^0-9+]/g, '')}`)}
          />
        </View>
      </Section>

      <Button label={tr('Sign out')} variant="danger" onPress={signOut} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, gap: 12 },
  underBar: { paddingTop: 0 }, // the AppBar leaves its own room at the top
  section: { gap: 12 },
  sectionLabel: { letterSpacing: 0.5 },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  alertText: { flex: 1, gap: 2 },
  divider: { height: StyleSheet.hairlineWidth },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  phoneText: { flex: 1, gap: 2 },
  callButton: { minHeight: 44, paddingHorizontal: 16 },
});
