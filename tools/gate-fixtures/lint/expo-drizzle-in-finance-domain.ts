// @lint-as: src/trackers/finance/domain/bad-expo.ts
// @expect: no-restricted-imports x3
import * as SQLite from 'expo-sqlite';
import { sqliteTable } from 'drizzle-orm/sqlite-core';
import { View } from 'react-native';

export { SQLite, sqliteTable, View };
