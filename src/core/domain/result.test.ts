import { fail, ok } from './result';

describe('Result', () => {
  it('builds ok and fail values', () => {
    expect(ok(1)).toEqual({ ok: true, value: 1 });
    expect(fail('core.trackerNotFound')).toEqual({ ok: false, code: 'core.trackerNotFound' });
  });
});
