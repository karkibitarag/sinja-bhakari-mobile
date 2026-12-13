// Choose how to get the sign-in code: by SMS to a Nepali mobile number, or by email to a Gmail address.
// Shared by the sign-in and create account screens.
import { Field, Segmented } from '@/components/ui/kit';
import { useLanguage } from '@/lib/language';
import { isGmail, isNepaliMobile } from '@/lib/validate';

export type SignInMethod = 'phone' | 'gmail';

export function MethodSwitch({ value, onChange }: { value: SignInMethod; onChange: (next: SignInMethod) => void }) {
  const { t } = useLanguage();
  return (
    <Segmented<SignInMethod>
      value={value}
      options={[
        { label: t('signin.mobile'), value: 'phone' },
        { label: 'Gmail', value: 'gmail' },
      ]}
      onChange={onChange}
    />
  );
}

export function PhoneField({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const rule = 'Enter 10 digits, starting with 96, 97 or 98';
  return (
    <Field
      label="signin.mobile"
      prefix="+977"
      placeholder="98XXXXXXXX"
      keyboardType="phone-pad"
      autoComplete="tel-national"
      maxLength={10}
      value={value}
      onChangeText={(next) => onChange(next.replace(/\D/g, ''))}
      hint={rule}
      error={value.length === 10 && !isNepaliMobile(value) ? rule : undefined}
    />
  );
}

export function GmailField({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  // Wait until the part after the @ looks finished before showing an error.
  const finished = /@[^@]+\.[^.@]{2,}$/.test(value.trim());
  return (
    <Field
      label="Gmail address"
      placeholder="name@gmail.com"
      keyboardType="email-address"
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="email"
      value={value}
      onChangeText={onChange}
      hint="We will email you a 6-digit code"
      error={finished && !isGmail(value) ? 'Use an address that ends in @gmail.com' : undefined}
    />
  );
}
