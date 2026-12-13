// Notifications inside the app: the bell with its count, the full list, and the message that slides over a screen
// when something new happens. The words are in supabase/functions/_shared/notice-text.ts.
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { noticeText } from '../../supabase/functions/_shared/notice-text';

import { Icon, type IconName } from '@/components/ui/icon';
import { AppBar, Card, IconButton, Row, Txt, useTokens } from '@/components/ui/kit';
import { when } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations, type Notice } from '@/lib/operations';
import { onPushTap, startPush } from '@/lib/push';
import { useSession, type Role } from '@/lib/session';
import { isLive } from '@/lib/supabase';

const SHOW_FOR = 6000; // how long a new message stays, in milliseconds

// The screen where this person can do something about it.
function screenFor(notice: Pick<Notice, 'kind' | 'orderNo'>, role: Role): Href {
  const no = notice.orderNo;
  if (role === 'customer') return no ? { pathname: '/order/[no]', params: { no } } : '/orders';
  if (notice.kind === 'low_stock') return role === 'admin' ? '/products' : '/stock';
  if (notice.kind === 'payment_to_check') return '/payments';
  if (!no) return role === 'admin' ? '/dashboard' : '/staff-orders';
  if (role === 'admin') return { pathname: '/bill/[no]', params: { no } };
  return notice.kind === 'new_order' ? { pathname: '/pack/[no]', params: { no } } : { pathname: '/delivery/[no]', params: { no } };
}

const iconFor = (kind: string): IconName =>
  kind.startsWith('payment') ? 'payment' : kind === 'low_stock' ? 'stock' : kind.startsWith('delivery') || kind === 'order_out' ? 'delivery' : 'orders';

// ---------------------------------------------------------------- the bell

export function NoticeBell() {
  const t = useTokens();
  const router = useRouter();
  const { t: tl } = useLanguage();
  const { notices } = useOperations();
  const count = notices.filter((n) => !n.seen).length;
  return (
    <View>
      <IconButton
        icon="bell"
        label={count > 0 ? tl('Notifications, {count} new', { count }) : 'Notifications'}
        onPress={() => router.push('/notifications')}
      />
      {count > 0 ? (
        <View pointerEvents="none" style={[styles.badge, { backgroundColor: t.primary }]}>
          <Txt variant="caption" tone="onPrimary" style={styles.badgeText}>
            {count > 9 ? '9+' : String(count)}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------- the list

export function NoticeList() {
  const t = useTokens();
  const router = useRouter();
  const { lang, t: tl } = useLanguage();
  const { role } = useSession();
  const { notices, markNoticesSeen } = useOperations();
  // The dot stays on what was new when the list was opened, although it now counts as seen.
  const [fresh] = useState(() => new Set(notices.filter((n) => !n.seen).map((n) => n.id)));
  const unseen = notices.some((n) => !n.seen);

  useEffect(() => {
    if (unseen) markNoticesSeen();
    // Also when one arrives while the list is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unseen]);

  return (
    <View style={[styles.fill, { backgroundColor: t.background }]}>
      <AppBar title="Notifications" />
      <ScrollView contentContainerStyle={styles.list}>
        {notices.length === 0 ? (
          <Txt variant="small" tone="muted">
            Nothing yet. News about orders will show here.
          </Txt>
        ) : null}
        {notices.map((n) => {
          const text = noticeText(n.kind, n.vars, lang, tl);
          if (!text) return null;
          return (
            <Pressable key={n.id} accessibilityRole="button" onPress={() => router.push(screenFor(n, role))}>
              <Card style={styles.card}>
                <Icon name={iconFor(n.kind)} size={22} color={t.primaryText} />
                <View style={styles.fill}>
                  <Row>
                    <Txt variant="label" style={styles.fill}>
                      {text.title}
                    </Txt>
                    {fresh.has(n.id) ? <View style={[styles.dot, { backgroundColor: t.primaryText }]} /> : null}
                  </Row>
                  <Txt variant="small">{text.body}</Txt>
                  <Txt variant="caption" tone="muted">
                    {when(n.at)}
                  </Txt>
                </View>
              </Card>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ---------------------------------------------------------------- a new message, over any screen

// Also connects this phone to push messages, for when the app is closed. Placed once, in src/app/_layout.tsx.
export function NoticeToast() {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { lang, t: tl } = useLanguage();
  const { role, userId } = useSession();
  const { notices, orders, loading } = useOperations();
  const known = useRef<{ who: string; ids: Set<string> } | null>(null);
  const [shown, setShown] = useState<Notice | null>(null);

  // Show only what arrives while the app is open. What was there at the start is in the list.
  useEffect(() => {
    if (loading) return;
    const who = `${role}-${userId}`;
    const before = known.current;
    known.current = { who, ids: new Set(notices.map((n) => n.id)) };
    if (before?.who !== who) {
      setShown(null);
      return;
    }
    const next = notices.find((n) => !n.seen && !before.ids.has(n.id));
    if (next) setShown(next);
  }, [notices, loading, role, userId]);

  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(null), SHOW_FOR);
    return () => clearTimeout(timer);
  }, [shown]);

  // Phones ask for permission. Employees need it at once; customers are asked when they have an order to follow.
  const wanted = role === 'staff' || role === 'admin' || (role === 'customer' && orders.length > 0);
  useEffect(() => {
    if (isLive && wanted && userId) void startPush(lang);
  }, [wanted, userId, lang]);

  // Tapping a push message opens its order.
  useEffect(() => {
    if (!role || role === 'guest') return;
    return onPushTap((orderNo) => router.push(orderNo ? screenFor({ kind: '', orderNo }, role) : '/notifications'));
  }, [role]);

  const text = shown && noticeText(shown.kind, shown.vars, lang, tl);
  if (!shown || !text) return null;
  return (
    <View style={[styles.toast, { top: insets.top + 8 }]} pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setShown(null);
          router.push(screenFor(shown, role));
        }}>
        <View accessibilityRole="alert" style={[styles.message, { backgroundColor: t.primary }]}>
          <Icon name={iconFor(shown.kind)} size={22} color={t.onPrimary} />
          <View style={styles.fill}>
            <Txt variant="label" tone="onPrimary">
              {text.title}
            </Txt>
            <Txt variant="small" tone="onPrimary">
              {text.body}
            </Txt>
          </View>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  badge: { position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 11, lineHeight: 14 },
  list: { padding: 16, paddingBottom: 32, gap: 12 },
  card: { flexDirection: 'row', gap: 12 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  toast: { position: 'absolute', left: 16, right: 16, maxWidth: 480, marginHorizontal: 'auto' },
  message: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16 },
});
