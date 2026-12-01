import { runTool } from '../test-utils/run-tool';

describe('check-migrations', () => {
  it('passes on the repository migrations', () => {
    const result = runTool('check-migrations.mjs', []);
    expect(result.output).toContain('check:migrations: drizzle OK.');
    expect(result.status).toBe(0);
  });

  it('fails on a snapshot collision from two branches', () => {
    const result = runTool('check-migrations.mjs', ['--out', 'tools/gate-fixtures/migrations/collision']);
    expect(result.status).toBe(1);
    expect(result.output).toContain('collision');
  });

  it('fails on a journal entry whose timestamp does not increase', () => {
    const result = runTool('check-migrations.mjs', ['--out', 'tools/gate-fixtures/migrations/out-of-order']);
    expect(result.status).toBe(1);
    expect(result.output).toContain('journal warning');
  });

  it('fails on unknown arguments', () => {
    expect(runTool('check-migrations.mjs', ['--nope']).status).toBe(1);
  });
});
