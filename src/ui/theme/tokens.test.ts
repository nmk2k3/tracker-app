import { colors, radius, spacing, typography } from './tokens';

const HEX = /^#[0-9A-F]{6}$/;

describe('theme tokens (DESIGN.md)', () => {
  it('gives every color token a light and a dark hex value', () => {
    expect(Object.keys(colors.dark).sort()).toEqual(Object.keys(colors.light).sort());
    for (const scheme of [colors.light, colors.dark]) {
      for (const value of Object.values(scheme)) expect(value).toMatch(HEX);
    }
  });

  // The full DESIGN.md frontmatter table: light value, then its `-dark` value.
  const DESIGN = {
    surfaceBase: ['#FBF8F1', '#1A1917'],
    surfaceRaised: ['#FFFFFF', '#24221F'],
    surfaceSunken: ['#F3EEE3', '#141311'],
    inkPrimary: ['#1F1D1A', '#EFEAE0'],
    inkSecondary: ['#5F584D', '#A59E92'],
    inkDisabled: ['#A8A091', '#5E5950'],
    borderHairline: ['#E6E0D4', '#34312C'],
    dotGrid: ['#D6CEBE', '#3A3631'],
    accent: ['#2F5D8A', '#8DB4DB'],
    onAccent: ['#FFFFFF', '#10202F'],
    income: ['#2E7451', '#74C69D'],
    expense: ['#A8402F', '#EE9585'],
    transfer: ['#5F584D', '#A59E92'],
    emptyDay: ['#B7791F', '#E0AE5C'],
    emptyDayFill: ['#FBEFD9', '#3A2E1A'],
    focusRing: ['#2F5D8A', '#8DB4DB'],
    danger: ['#A8402F', '#EE9585'],
    accentFill: ['#E1EAF3', '#22303D'],
    incomeFill: ['#DEEFE4', '#1D3328'],
    expenseFill: ['#F7E1DC', '#3B2420'],
    highlight: ['#F9E08B', '#3E4F63'],
  } as const;

  it('matches every DESIGN.md color in light and dark', () => {
    const light = Object.fromEntries(Object.entries(DESIGN).map(([token, [value]]) => [token, value]));
    const dark = Object.fromEntries(Object.entries(DESIGN).map(([token, [, value]]) => [token, value]));
    expect(colors.light).toEqual(light);
    expect(colors.dark).toEqual(dark);
  });

  it('sets every typography role in Inter at 400, 500 or 600', () => {
    for (const role of Object.values(typography)) {
      expect(role.fontFamily).toBe('Inter');
      expect(['400', '500', '600']).toContain(role.fontWeight);
    }
  });

  it('uses tabular figures on amount-display, amount and numpad only', () => {
    const tabular = Object.entries(typography)
      .filter(([, role]) => 'fontVariant' in role && role.fontVariant?.includes('tabular-nums'))
      .map(([name]) => name)
      .sort();
    expect(tabular).toEqual(['amount', 'amountDisplay', 'numpad']);
  });

  it('matches the DESIGN.md type scale', () => {
    expect(typography.amountDisplay).toMatchObject({
      fontSize: 34,
      lineHeight: 40,
      fontWeight: '600',
      letterSpacing: -0.5,
    });
    expect(typography.title).toMatchObject({ fontSize: 20, lineHeight: 28, fontWeight: '600' });
    expect(typography.body).toMatchObject({ fontSize: 16, lineHeight: 24, fontWeight: '400' });
    expect(typography.amount).toMatchObject({ fontSize: 16, lineHeight: 24, fontWeight: '500' });
    expect(typography.label).toMatchObject({ fontSize: 14, lineHeight: 20, fontWeight: '500' });
    expect(typography.meta).toMatchObject({ fontSize: 12, lineHeight: 16, fontWeight: '400' });
    expect(typography.numpad).toMatchObject({ fontSize: 24, lineHeight: 32, fontWeight: '500' });
    expect(typography.tabLabel).toEqual({ fontFamily: 'Inter', fontSize: 12, lineHeight: 16, fontWeight: '500' });
  });

  it('has the 4px spacing scale and radius tokens', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map((step) => spacing[step as keyof typeof spacing])).toEqual([
      4, 8, 12, 16, 24, 32, 48,
    ]);
    expect(spacing).toMatchObject({ margin: 16, dotGridPitch: 16, tapMin: 48 });
    expect(radius).toEqual({ sm: 6, md: 12, lg: 20, full: 9999 });
  });
});
