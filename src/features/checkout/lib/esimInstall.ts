import { Platform } from 'react-native';

/** "LPA:1$smdp.example.com$ACTIVATION-CODE" → its parts, for manual entry in phone settings. */
export function parseLpa(lpa: string) {
  const [, smdp = '', activationCode = ''] = lpa.split('$');
  return { smdp, activationCode };
}

/** Apple's eSIM setup link opens the installer from iOS 17.4. */
function iosSupportsOneTap() {
  const [major = 0, minor = 0] = String(Platform.Version).split('.').map(Number);
  return major > 17 || (major === 17 && minor >= 4);
}

/**
 * One-tap install links (iOS 17.4+, Android 10+ with Google's eSIM setup), as
 * on the web success page. null on the web, where there's no phone to install
 * on, and on older iPhones, which install from the QR code or the codes instead.
 */
export function oneTapInstallUrl(lpa: string): string | null {
  const carddata = encodeURIComponent(lpa);
  if (Platform.OS === 'ios') {
    return iosSupportsOneTap() ? `https://esimsetup.apple.com/esim_qrcode_provisioning?carddata=${carddata}` : null;
  }
  if (Platform.OS === 'android') return `https://esimsetup.android.com/esim_qrcode_provisioning?carddata=${carddata}`;
  return null;
}

export { formatMoney } from '@/i18n';
