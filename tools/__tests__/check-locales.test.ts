import { runTool, withTempDir } from '../test-utils/run-tool';

function check(vi: unknown, en: unknown) {
  let result = { status: null as number | null, output: '' };
  withTempDir((write) => {
    result = runTool('check-locales.mjs', [write('vi.json', vi), write('en.json', en)]);
  });
  return result;
}

describe('check-locales', () => {
  it('passes on the repository locales', () => {
    expect(runTool('check-locales.mjs', []).status).toBe(0);
  });

  it('passes on identical nested key sets with different values', () => {
    const result = check(
      { core: { save: 'Lưu', nav: { home: 'Trang chủ' } } },
      { core: { save: 'Save', nav: { home: 'Home' } } },
    );
    expect(result.status).toBe(0);
  });

  it('fails and lists a key present in vi but missing in en', () => {
    const result = check({ core: { save: 'Lưu', cancel: 'Hủy' } }, { core: { save: 'Save' } });
    expect(result.status).toBe(1);
    expect(result.output).toMatch(/missing in .*en\.json:\s*\n\s*- core\.cancel/);
  });

  it('fails and lists nested keys missing on both sides per file', () => {
    const result = check(
      { finance: { category: { food: 'Ăn uống' } } },
      { finance: { category: { travel: 'Transport' } } },
    );
    expect(result.status).toBe(1);
    expect(result.output).toMatch(/missing in .*en\.json:\s*\n\s*- finance\.category\.food/);
    expect(result.output).toMatch(/missing in .*vi\.json:\s*\n\s*- finance\.category\.travel/);
  });

  it('treats a leaf and an object at the same key as different', () => {
    const result = check({ core: { title: 'Trabit' } }, { core: { title: { short: 'Trabit' } } });
    expect(result.status).toBe(1);
    expect(result.output).toContain('core.title.short');
  });

  it('treats an empty object and a string at the same key as different', () => {
    const result = check({ c: {} }, { c: 'z' });
    expect(result.status).toBe(1);
    expect(result.output).toContain('c{}');
  });

  it('fails on invalid JSON', () => {
    const result = check('{ not json', {});
    expect(result.status).toBe(1);
  });

  it('fails on the wrong number of arguments', () => {
    expect(runTool('check-locales.mjs', ['only-one.json']).status).toBe(1);
  });
});
