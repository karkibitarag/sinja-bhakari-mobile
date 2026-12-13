// Sends one notification to a person's phones through Expo's push service.
//
// Called by the database: a webhook on new rows in "notices" (docs/BACKEND.md shows how to make it).
// The webhook sends a password of its own, kept in the PUSH_SECRET setting, so nobody else can use this address.
import { server } from '../_shared/clients.ts';
import { noticeText } from '../_shared/notice-text.ts';

Deno.serve(async (req) => {
  const secret = Deno.env.get('PUSH_SECRET') ?? '';
  if (secret === '' || req.headers.get('x-push-secret') !== secret) return new Response('not allowed', { status: 401 });

  const { record } = await req.json();
  if (!record?.user_id) return Response.json({ sent: 0 });

  const db = server();
  const { data: phones, error } = await db.from('push_tokens').select('token, language').eq('user_id', record.user_id);
  if (error) return new Response(error.message, { status: 500 });

  const messages = (phones ?? []).flatMap(({ token, language }) => {
    const text = noticeText(record.kind, record.vars ?? {}, language);
    return text ? [{ to: token, ...text, sound: 'default', channelId: 'orders', priority: 'high', data: { order: record.order_no } }] : [];
  });
  if (messages.length === 0) return Response.json({ sent: 0 });

  const answer = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(messages),
  });
  if (!answer.ok) return new Response(`push service said ${answer.status}`, { status: 502 });

  // Forget phones where the app was removed.
  const { data: tickets = [] } = await answer.json();
  const gone = messages.filter((_, i) => tickets[i]?.details?.error === 'DeviceNotRegistered').map((m) => m.to);
  if (gone.length > 0) await db.from('push_tokens').delete().in('token', gone);
  return Response.json({ sent: messages.length - gone.length });
});
