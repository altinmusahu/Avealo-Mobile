import Constants from 'expo-constants';

type Extra = { apiUrl?: string };

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

if (!extra.apiUrl) {
  throw new Error('Missing "expo.extra.apiUrl" in app.json');
}

/** Base URL of the Avealo API, without a trailing slash. Set in app.json → expo.extra.apiUrl. */
export const API_URL = extra.apiUrl.replace(/\/+$/, '');

/** The website the API lives on ("https://avealo.com"), for images and web links. */
export const SITE_URL = API_URL.replace(/\/api$/, '');
