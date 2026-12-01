/// <reference types="node" />
import path from 'node:path';

import allowlist from '../../deps-allowlist.json';
import { ROOT, runTool, withTempDir } from '../test-utils/run-tool';

const ALLOWLIST = path.join(ROOT, 'deps-allowlist.json');

function check(dependencies: Record<string, string>) {
  let result = { status: null as number | null, output: '' };
  withTempDir((write) => {
    const pkg = write('package.json', { name: 'fixture', dependencies });
    result = runTool('check-deps.mjs', ['--package', pkg, '--allowlist', ALLOWLIST]);
  });
  return result;
}

describe('check-deps', () => {
  it('passes on the repository package.json', () => {
    expect(runTool('check-deps.mjs', []).status).toBe(0);
  });

  it('passes when every dependency is on the allowlist', () => {
    const result = check({ expo: '58.1.0', 'expo-router': '58.0.33', 'expo-dev-client': '~58.0.22' });
    expect(result.status).toBe(0);
  });

  it('passes with no dependencies', () => {
    expect(check({}).status).toBe(0);
  });

  it('fails and names a package missing from the allowlist', () => {
    const result = check({ expo: '58.1.0', 'left-pad': '1.3.0' });
    expect(result.status).toBe(1);
    expect(result.output).toContain('not on');
    expect(result.output).toContain('left-pad');
  });

  it.each([
    'expo-updates',
    'expo-local-authentication',
    'expo-screen-capture',
    'react-native-web',
    'react-dom',
    '@sentry/react-native',
    '@react-native-firebase/analytics',
    'posthog-react-native',
  ])('fails and names the banned package %s', (name) => {
    const result = check({ expo: '58.1.0', [name]: '1.0.0' });
    expect(result.status).toBe(1);
    expect(result.output).toContain(`banned: ${name}`);
  });

  function checkPackage(pkg: object) {
    let result = { status: null as number | null, output: '' };
    withTempDir((write) => {
      result = runTool('check-deps.mjs', ['--package', write('package.json', pkg), '--allowlist', ALLOWLIST]);
    });
    return result;
  }

  it('does not apply the allowlist to devDependencies', () => {
    const result = checkPackage({ dependencies: { expo: '58.1.0' }, devDependencies: { 'left-pad': '1' } });
    expect(result.status).toBe(0);
  });

  it('fails on a banned package in devDependencies', () => {
    const result = checkPackage({ dependencies: { expo: '58.1.0' }, devDependencies: { 'expo-updates': '1' } });
    expect(result.status).toBe(1);
    expect(result.output).toContain('banned: expo-updates');
  });

  it('fails on a banned package in optionalDependencies', () => {
    const result = checkPackage({ dependencies: { expo: '58.1.0' }, optionalDependencies: { 'react-dom': '1' } });
    expect(result.status).toBe(1);
    expect(result.output).toContain('banned: react-dom');
  });

  it('applies the allowlist to optionalDependencies', () => {
    const result = checkPackage({ dependencies: { expo: '58.1.0' }, optionalDependencies: { 'left-pad': '1' } });
    expect(result.status).toBe(1);
    expect(result.output).toContain('left-pad');
  });

  it('fails on an unreadable package file', () => {
    const result = runTool('check-deps.mjs', ['--package', path.join(ROOT, 'does-not-exist.json')]);
    expect(result.status).toBe(1);
  });

  it('allowlist contains no web packages', () => {
    const names = Object.values(allowlist).filter(Array.isArray).flat();
    expect(names).not.toContain('react-dom');
    expect(names).not.toContain('react-native-web');
  });
});
