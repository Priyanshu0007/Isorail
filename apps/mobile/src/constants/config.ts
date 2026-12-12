import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEV_API_PORT = 8787;

/**
 * In development, talk to the API on the same machine as the Expo dev server.
 * Using the dev server's host (your computer's LAN IP) lets a phone on the same
 * Wi-Fi reach it; `localhost` would point at the phone itself.
 */
function devApiUrl() {
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (Platform.OS === 'web' || !host) return `http://localhost:${DEV_API_PORT}`;
  return `http://${host}:${DEV_API_PORT}`;
}

/** Set EXPO_PUBLIC_API_URL (e.g. https://isorail-api.vercel.app) for builds and deployed web. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? devApiUrl()).replace(/\/$/, '');

export const DEFAULT_NETWORK_ID = 'delhi-dmrc';
