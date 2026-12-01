import { Platform } from 'react-native';

/** "LPA:1$smdp.example.com$ACTIVATION-CODE" → its parts, for manual entry in phone settings. */
export function parseLpa(lpa: string) {
  const [, smdp = '', activationCode = ''] = lpa.split('$');
  return { smdp, activationCode };
}

/**
 * One-tap install links (iOS 17.4+, Android 10+ with Google's eSIM setup), as
 * on the web success page. null on the web, where there's no phone to install on.
 */
export function oneTapInstallUrl(lpa: string): string | null {
  const carddata = encodeURIComponent(lpa);
  if (Platform.OS === 'ios') return `https://esimsetup.apple.com/esim_qrcode_provisioning?carddata=${carddata}`;
  if (Platform.OS === 'android') return `https://esimsetup.android.com/esim_qrcode_provisioning?carddata=${carddata}`;
  return null;
}

export function formatMoney(minor: number, currency: string) {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(minor / 100);
  } catch {
    return `${currency} ${(minor / 100).toFixed(2)}`;
  }
}
