import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { colors } from '../../destinations/theme';
import { oneTapInstallUrl, parseLpa } from '../lib/esimInstall';

/**
 * Everything needed to install an eSIM: one-tap install on this phone, the QR
 * code to scan from another screen, and the manual codes with copy buttons.
 */
export default function InstallBlock({ lpa }: { lpa: string }) {
  const installUrl = oneTapInstallUrl(lpa);
  const { smdp, activationCode } = parseLpa(lpa);

  return (
    <View style={styles.block}>
      {installUrl && (
        <Pressable
          accessibilityRole="button"
          onPress={() => Linking.openURL(installUrl)}
          style={({ pressed }) => [styles.install, pressed && styles.pressed]}
        >
          <Ionicons name="download-outline" size={19} color={colors.white} />
          <Text style={styles.installLabel}>
            Install on this {Platform.OS === 'ios' ? 'iPhone' : 'phone'}
          </Text>
        </Pressable>
      )}

      <View style={styles.qrCard}>
        <View style={styles.qr} accessible accessibilityRole="image" accessibilityLabel="eSIM QR code">
          <QRCode value={lpa} size={188} color={colors.navy} backgroundColor={colors.white} ecl="M" />
        </View>
        <Text style={styles.hint}>
          {installUrl
            ? 'Installing on a different phone? Scan this code with its camera.'
            : 'Scan this code with the camera of the phone you’re travelling with.'}
        </Text>
      </View>

      <View style={styles.codes}>
        <Text style={styles.codesTitle}>Manual installation</Text>
        {smdp ? <CopyRow label="SM-DP+ address" value={smdp} /> : null}
        {activationCode ? <CopyRow label="Activation code" value={activationCode} /> : null}
        <CopyRow label="Full code (LPA)" value={lpa} />
      </View>
    </View>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await Clipboard.setStringAsync(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <View style={styles.copyRow}>
      <View style={styles.copyText}>
        <Text style={styles.copyLabel}>{label}</Text>
        <Text selectable style={styles.copyValue}>{value}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Copy ${label}`}
        onPress={copy}
        hitSlop={8}
        style={styles.copyButton}
      >
        <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={17} color={copied ? colors.success : colors.blue} />
        <Text style={[styles.copyButtonLabel, copied && { color: colors.success }]}>{copied ? 'Copied' : 'Copy'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 14, alignSelf: 'stretch' },
  install: {
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  pressed: { opacity: 0.85 },
  installLabel: { color: colors.white, fontSize: 15, fontWeight: '700' },
  qrCard: { alignItems: 'center', gap: 12, padding: 18, borderRadius: 20, backgroundColor: colors.paper },
  qr: { padding: 12, backgroundColor: colors.white, borderRadius: 16 },
  hint: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center' },
  codes: { gap: 10 },
  codesTitle: { color: colors.navy, fontSize: 15, fontWeight: '700' },
  copyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  copyText: { flex: 1, gap: 2 },
  copyLabel: { color: colors.muted, fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  copyValue: {
    color: colors.navy,
    fontSize: 13,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
  copyButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  copyButtonLabel: { color: colors.blue, fontSize: 13, fontWeight: '700' },
});
