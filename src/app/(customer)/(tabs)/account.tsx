import { GuestGate } from '@/components/guest-gate';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button, Card, Field, LinkRow, Row, Segmented, Txt, useTokens } from '@/components/ui/kit';
import { type Mode, useAppearance } from '@/lib/appearance';
import { type Lang, useLanguage } from '@/lib/language';
import { composeAddress, type Profile, useProfile } from '@/lib/profile';
import { useSession } from '@/lib/session';

// Placeholder until the client gives the store's real number.
const STORE_PHONE = '+977 01-XXXXXXX';

function AccountScreen() {
  const router = useRouter();
  const t = useTokens();
  const { signOut } = useSession();
  const { profile, saveProfile } = useProfile();
  const { t: tr, lang, setLang } = useLanguage();
  const { mode, setMode } = useAppearance();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Profile>(profile);
  const [showHelp, setShowHelp] = useState(false);

  const initials = profile.name
    .split(' ')
    .map((word) => word[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <Txt variant="h1">{tr('account.title')}</Txt>

      <Row>
        <View style={[styles.avatar, { backgroundColor: t.primary }]}>
          <Txt variant="label" tone="onPrimary">
            {initials}
          </Txt>
        </View>
        <View style={styles.grow}>
          <Txt variant="h2">{profile.name}</Txt>
          <Txt variant="small" tone="muted">
            {`+977 ${profile.phone}`}
          </Txt>
          {profile.email ? (
            <Txt variant="small" tone="muted" numberOfLines={1}>
              {profile.email}
            </Txt>
          ) : null}
        </View>
      </Row>

      <Card>
        <Row>
          <Txt variant="label">{tr('account.address')}</Txt>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setDraft(profile);
              setEditing((open) => !open);
            }}>
            <Txt variant="label" tone="primary">
              {editing ? tr('account.close') : tr('account.edit')}
            </Txt>
          </Pressable>
        </Row>

        {editing ? (
          <View style={styles.editor}>
            <Field
              label="Municipality and district"
              value={draft.area}
              onChangeText={(area) => setDraft({ ...draft, area })}
            />
            <Field
              label="Ward number"
              keyboardType="number-pad"
              value={draft.ward}
              onChangeText={(v) => setDraft({ ...draft, ward: v.replace(/[^0-9]/g, '') })}
            />
            <Field label="Tole or street" value={draft.tole} onChangeText={(tole) => setDraft({ ...draft, tole })} />
            <Field
              label="House number and landmark (optional)"
              multiline
              value={draft.house}
              onChangeText={(house) => setDraft({ ...draft, house })}
            />
            <Field
              label="Note for rider (optional)"
              value={draft.note}
              onChangeText={(note) => setDraft({ ...draft, note })}
            />
            <Button
              label={tr('account.save')}
              disabled={draft.area.trim() === '' || draft.ward.trim() === '' || draft.tole.trim() === ''}
              onPress={() => {
                const parts = { house: draft.house, tole: draft.tole, ward: draft.ward, area: draft.area };
                saveProfile({ ...draft, area: draft.area.trim(), address: composeAddress(parts) });
                setEditing(false);
              }}
            />
          </View>
        ) : (
          <>
            <Txt variant="small">{profile.address}</Txt>
            {profile.note ? (
              <Txt variant="caption" tone="muted">
                {profile.note}
              </Txt>
            ) : null}
          </>
        )}
      </Card>

      <Card style={styles.settings}>
        <Txt variant="label">{tr('account.appearance')}</Txt>
        <Segmented<Mode>
          value={mode}
          options={[
            { label: tr('account.light'), value: 'light' },
            { label: tr('account.dark'), value: 'dark' },
          ]}
          onChange={setMode}
        />
        <Txt variant="label">{tr('account.language')}</Txt>
        <Segmented<Lang>
          value={lang}
          options={[
            { label: 'English', value: 'en' },
            { label: 'नेपाली', value: 'ne' },
          ]}
          onChange={setLang}
        />
      </Card>

      <Card style={styles.list}>
        <LinkRow icon="orders" label="account.myOrders" onPress={() => router.navigate('/orders')} />
        <View style={[styles.divider, { backgroundColor: t.border }]} />
        <LinkRow icon="bulk" label="Bulk or event order" onPress={() => router.navigate('/bulk-order')} />
        <View style={[styles.divider, { backgroundColor: t.border }]} />
        <LinkRow
          icon="bell"
          label="account.notifications"
          trailing={null}
          right={
            <Txt variant="small" tone="muted">
              On
            </Txt>
          }
        />
        <View style={[styles.divider, { backgroundColor: t.border }]} />
        <LinkRow
          icon="phone"
          label="account.help"
          trailing={showHelp ? 'expand' : 'chevron'}
          onPress={() => setShowHelp((open) => !open)}
        />
        {showHelp ? (
          <View style={styles.help}>
            <Txt variant="small">{tr('Call the store: {phone}', { phone: STORE_PHONE })}</Txt>
          </View>
        ) : null}
      </Card>

      <Button label={tr('account.signOut')} variant="danger" onPress={signOut} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, gap: 16 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  editor: { gap: 12 },
  list: { paddingVertical: 4, gap: 0 },
  divider: { height: StyleSheet.hairlineWidth },
  help: { paddingLeft: 34, paddingBottom: 14, gap: 4 },
  settings: { gap: 12 },
});

export default function GatedAccountScreen() {
  return (
    <GuestGate title="Your account" message="Sign in to see your profile, delivery address and orders.">
      <AccountScreen />
    </GuestGate>
  );
}
