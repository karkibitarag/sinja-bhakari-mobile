// English or Nepali, shown the same way everywhere it can be changed.
import { Segmented } from '@/components/ui/kit';
import { type Lang, useLanguage } from '@/lib/language';

export function LanguageSwitch() {
  const { lang, setLang } = useLanguage();
  return (
    <Segmented<Lang>
      value={lang}
      // Each language is written in itself, so people can find theirs whatever the app is set to.
      options={[
        { label: 'English', value: 'en' },
        { label: 'नेपाली', value: 'ne' },
      ]}
      onChange={setLang}
    />
  );
}
