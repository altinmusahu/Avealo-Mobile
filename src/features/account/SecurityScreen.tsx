import AccountScaffold from './components/AccountScaffold';
import { SettingsGroup, SettingsRow } from './components/SettingsList';
import { useSecurityViewModel } from './viewModels/useSecurityViewModel';

export default function SecurityScreen() {
  const vm = useSecurityViewModel();

  return (
    <AccountScaffold title="Password & security" notice={vm.notice}>
      <SettingsGroup title="Password" footer={`We’ll email a link to ${vm.email} so you can set a new password.`}>
        <SettingsRow
          icon="key-outline"
          label="Change password"
          detail="We’ll email you a link"
          loading={vm.sendingReset}
          onPress={vm.changePassword}
        />
      </SettingsGroup>

      <SettingsGroup
        title="Devices & sign-in"
        footer="Seeing where you’re signed in, signing out other devices and connecting Google or Apple are coming in a later update."
      >
        <SettingsRow icon="phone-portrait-outline" label="Active sessions" badge="Coming soon" disabled />
        <SettingsRow icon="logo-google" label="Sign-in methods" badge="Coming soon" disabled />
      </SettingsGroup>

      <SettingsGroup>
        <SettingsRow icon="log-out-outline" label="Sign out" destructive loading={vm.signingOut} onPress={vm.signOut} />
      </SettingsGroup>

      <SettingsGroup
        title="Danger zone"
        footer="Installed eSIMs keep working until they expire; receipts are kept as required by law."
      >
        <SettingsRow icon="trash-outline" label="Delete account" destructive onPress={vm.deleteAccount} />
      </SettingsGroup>
    </AccountScaffold>
  );
}
