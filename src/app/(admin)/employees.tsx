import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppBar, Button, Card, Field, Pill, Row, Screen, Segmented, Txt } from '@/components/ui/kit';
import { useLanguage } from '@/lib/language';
import { useOperations, type Employee } from '@/lib/operations';
import { DEMO_ADMIN, useSession } from '@/lib/session';
import { toStoreError } from '@/lib/store/errors';
import { isLive } from '@/lib/supabase';

const EMAIL = /^\S+@\S+\.\S+$/;
const roleLabel = { staff: 'Staff', admin: 'Admin' } as const;

// Who works in the store, and what each person can open:
//   Staff  packing, stock and deliveries. Their names are also the riders to choose from
//   Admin  everything, also payments, prices and this screen
// New people choose their own password with "Forgot password?", so nobody else ever knows it.
export default function EmployeesScreen() {
  const { t } = useLanguage();
  const { account } = useSession();
  const { employees, addEmployee, setEmployeeRole } = useOperations();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Employee['role']>('staff');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [added, setAdded] = useState('');
  const [changing, setChanging] = useState<string | null>(null); // the person whose access is being changed

  const me = isLive ? (account?.email ?? '') : DEMO_ADMIN;
  const valid = name.trim() !== '' && EMAIL.test(email.trim());

  const add = async () => {
    setSaving(true);
    setError('');
    setAdded('');
    try {
      await addEmployee(email.trim(), name.trim(), role);
      setAdded(email.trim());
      setName('');
      setEmail('');
      setRole('staff');
    } catch (problem) {
      const why = toStoreError(problem);
      setError(t(why.text, why.vars));
    }
    setSaving(false);
  };

  return (
    <Screen scroll>
      <AppBar title="Employees" />

      <Card style={styles.card}>
        <Txt variant="label">Add an employee</Txt>
        <Field label="Full name" maxLength={120} value={name} onChangeText={setName} />
        <Field
          label="Email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={200}
          value={email}
          onChangeText={setEmail}
        />
        <Segmented<Employee['role']>
          value={role}
          options={[
            { label: t('Staff'), value: 'staff' },
            { label: t('Admin'), value: 'admin' },
          ]}
          onChange={setRole}
        />
        <Txt variant="caption" tone="muted">
          {role === 'staff' ? 'Packing, stock and deliveries.' : 'Everything, also payments, prices and employees.'}
        </Txt>
        {error ? (
          <Txt variant="small" tone="danger" accessibilityRole="alert">
            {error}
          </Txt>
        ) : null}
        <Button label="Add employee" disabled={!valid} loading={saving} onPress={() => void add()} />
        {added ? (
          <Txt variant="small" tone="primary" accessibilityRole="alert">
            {t('{email} is added. Ask them to open the employee sign-in, tap "Forgot password?" and choose a password.', { email: added })}
          </Txt>
        ) : null}
      </Card>

      {employees.map((person) => {
        const self = person.email === me;
        const other = person.role === 'staff' ? 'admin' : 'staff';
        return (
          <Card key={person.id} style={styles.card}>
            <Row>
              <View style={styles.fill}>
                <Txt variant="label">{person.name || person.email}</Txt>
                <Txt variant="caption" tone="muted">
                  {person.email}
                </Txt>
              </View>
              <Pill label={roleLabel[person.role]} tone={person.role === 'admin' ? 'primary' : 'neutral'} />
            </Row>
            {self ? (
              <Txt variant="caption" tone="muted">
                This is you. Only another admin can change your access.
              </Txt>
            ) : changing === person.id ? (
              <>
                <Button
                  label={other === 'admin' ? 'Make admin' : 'Make staff'}
                  variant="secondary"
                  onPress={() => {
                    setEmployeeRole(person.id, other);
                    setChanging(null);
                  }}
                />
                <Button
                  label="Remove from the store team"
                  variant="danger"
                  onPress={() => {
                    setEmployeeRole(person.id, 'customer');
                    setChanging(null);
                  }}
                />
                <Txt variant="caption" tone="muted">
                  Removing takes effect at once. They can still use the app as a customer.
                </Txt>
                <Button label="Cancel" variant="ghost" onPress={() => setChanging(null)} />
              </>
            ) : (
              <Button label="Change access" variant="ghost" onPress={() => setChanging(person.id)} />
            )}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { gap: 10 },
});
