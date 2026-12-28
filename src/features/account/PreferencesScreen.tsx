import { useI18n } from '@/i18n';
import { DISPLAY_CURRENCIES } from '@/services/currency/currencyTypes';
import AccountScaffold from './components/AccountScaffold';
import { RadioRow, SettingsGroup } from './components/SettingsList';
import { LANGUAGES } from './lib/accountLogic';
import { usePreferencesViewModel } from './viewModels/usePreferencesViewModel';

export default function PreferencesScreen() {
  const vm = usePreferencesViewModel();
  const { t } = useI18n();

  return (
    <AccountScaffold title={t.preferences.title} notice={vm.notice}>
      <SettingsGroup title={t.preferences.language} footer={t.preferences.languageFooter}>
        {LANGUAGES.map((option) => (
          <RadioRow
            key={option.value}
            label={option.label}
            selected={vm.locale === option.value}
            disabled={vm.saving}
            onPress={() => vm.setLocale(option.value)}
          />
        ))}
      </SettingsGroup>

      <SettingsGroup
        title={t.preferences.currency}
        footer={vm.rateMissing ? `${t.preferences.rateUnavailable} ${t.preferences.currencyFooter}` : t.preferences.currencyFooter}
      >
        {DISPLAY_CURRENCIES.map((code) => (
          <RadioRow
            key={code}
            label={code}
            detail={t.preferences.currencies[code]}
            selected={vm.currency === code}
            disabled={vm.saving}
            onPress={() => vm.setCurrency(code)}
          />
        ))}
      </SettingsGroup>
    </AccountScaffold>
  );
}
