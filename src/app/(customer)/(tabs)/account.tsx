import { GuestGate } from '@/components/guest-gate';
import { PhoneField } from '@/components/sign-in-method';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';

import { LanguageSwitch } from '@/components/language-switch';
import { Button, Card, Field, LinkRow, Row, Segmented, Txt, useTokens } from '@/components/ui/kit';
import { STORE_PHONE } from '@/constants/store';
import { type Mode, useAppearance } from '@/lib/appearance';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';
import { composeAddress, isComplete, type Profile, useProfile } from '@/lib/profile';
import { useSession } from '@/lib/session';
import { toStoreError } from '@/lib/store/errors';
import { isLive } from '@/lib/supabase';
import { isNepaliMobile } from '@/lib/validate';

// The customer's own page: name and address, light or dark, language, links and sign out.

function AccountScreen() {
  const router = useRouter();
  const t = useTokens();
  const { signOut } = useSession();
  const { noticeChoice, setNoticeChoice } = useOperations();
  const { profile, saveProfile } = useProfile();
  const { t: tr } = useLanguage();
  const { mode, setMode } = useAppearance();
  // A new customer has no details yet, so the form is already open.
  const [editing, setEditing] = useState(!isComplete(profile));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<Profile>(profile);
  const [showHelp, setShowHelp] = useState(false);

  // The demo phone number is a placeholder, so it is only checked live.
  const phoneOk = !isLive || isNepaliMobile(draft.phone);
  const draftOk =
    draft.name.trim() !== '' && phoneOk && draft.area.trim() !== '' && draft.ward.trim() !== '' && draft.tole.trim() !== '';

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await saveProfile({ ...draft, name: draft.name.trim(), area: draft.area.trim(), address: composeAddress(draft) });
      setEditing(false);
    } catch (problem) {
      setError(toStoreError(problem).text);
    }
    setSaving(false);
  };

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
          <Txt variant="h2">{profile.name || 'Add your name'}</Txt>
          {profile.phone ? (
            <Txt variant="small" tone="muted">
              {`+977 ${profile.phone}`}
            </Txt>
          ) : null}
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
            <Field label="Full name" value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} />
            <PhoneField value={draft.phone} onChange={(phone) => setDraft({ ...draft, phone })} />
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
            {error ? (
              <Txt variant="small" tone="danger" accessibilityRole="alert">
                {error}
              </Txt>
            ) : null}
            <Button label="account.save" disabled={!draftOk} loading={saving} onPress={() => void save()} />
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
        <LanguageSwitch />
      </Card>

      <Card style={styles.list}>
        <LinkRow icon="orders" label="account.myOrders" onPress={() => router.navigate('/orders')} />
        <View style={[styles.divider, { backgroundColor: t.border }]} />
        <LinkRow icon="bulk" label="Bulk or event order" onPress={() => router.navigate('/bulk-order')} />
        <View style={[styles.divider, { backgroundColor: t.border }]} />
        <LinkRow
          icon="bell"
          label="account.notifications"
          onPress={() => router.push('/notifications')}
        />
        <Row style={styles.choice}>
          <Txt variant="small" tone="muted" style={styles.grow}>
            Tell me about my orders
          </Txt>
          <Switch
            accessibilityLabel={tr('Tell me about my orders')}
            value={noticeChoice.orders}
            onValueChange={(orders) => setNoticeChoice({ ...noticeChoice, orders })}
            trackColor={{ false: t.backgroundSelected, true: t.primary }}
            thumbColor={t.onPrimary}
          />
        </Row>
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
  choice: { paddingLeft: 34, paddingBottom: 10 },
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
