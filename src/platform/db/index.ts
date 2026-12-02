// platform/db public API (AD-16). Driver-free on purpose: the device startup routine
// (./expo, ./use-database-startup) and the Node test driver (./node) are imported by path,
// so consumers of runInTransaction/newId never load expo-sqlite or native modules.
export { getDatabase, runInTransaction } from './database';
export { newId, nowIso } from './ids';
export type { AppDatabase, Transaction } from './types';
