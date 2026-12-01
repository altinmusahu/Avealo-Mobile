import AccountScaffold from './components/AccountScaffold';
import { RadioRow, SettingsGroup } from './components/SettingsList';
import { CURRENCIES, LANGUAGES } from './lib/accountLogic';
import { usePreferencesViewModel } from './viewModels/usePreferencesViewModel';

export default function PreferencesScreen() {
  const vm = usePreferencesViewModel();
  const language = vm.locale.split('-')[0];

  return (
    <AccountScaffold title="Preferences" notice={vm.notice}>
      <SettingsGroup title="Language" footer="Your preferred language for your Avealo account.">
        {LANGUAGES.map((option) => (
          <RadioRow
            key={option.value}
            label={option.label}
            selected={language === option.value}
            disabled={vm.saving}
            onPress={() => vm.setLocale(option.value)}
          />
        ))}
      </SettingsGroup>

      <SettingsGroup title="Currency" footer="Your preferred currency for your account. Plans are currently priced and charged in US dollars.">
        {CURRENCIES.map((option) => (
          <RadioRow
            key={option.value}
            label={option.value}
            detail={option.label}
            selected={vm.currency === option.value}
            disabled={vm.saving}
            onPress={() => vm.setCurrency(option.value)}
          />
        ))}
      </SettingsGroup>
    </AccountScaffold>
  );
}
