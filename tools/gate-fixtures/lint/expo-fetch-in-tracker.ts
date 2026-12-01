// @lint-as: src/trackers/finance/app/bad-expo-fetch.ts
// @expect: no-restricted-syntax
import { fetch as expoFetch } from 'expo/fetch';

export const load = expoFetch;
