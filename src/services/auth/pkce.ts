import * as Crypto from 'expo-crypto';

/**
 * A one-time secret (verifier) and its SHA-256 hash (challenge), as in OAuth PKCE.
 * The backend gets the challenge when Google sign-in starts and only hands out a
 * session for the matching verifier, so a code caught by another app is useless.
 */
export async function createPkcePair(): Promise<{ verifier: string; challenge: string }> {
  // 32 random bytes as hex: 64 characters, all allowed in a PKCE verifier.
  const verifier = Array.from(Crypto.getRandomBytes(32), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  const base64 = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
    encoding: Crypto.CryptoEncoding.BASE64,
  });
  const challenge = base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return { verifier, challenge };
}
