# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

- **Primary:** people who tried an expense app and drifted away, especially students and young professionals in Vietnam. Students are the most promising later segment: their money arrives on an allowance or scholarship cycle, not a monthly salary.
- **First user:** the founder, a busy person who logs in weekend batches and currently juggles separate spending and gym apps.
- Daily loggers are first-class too; the product must not over-fit to batch logging.

## Product Purpose

Trabit shows people where their money went, so they can correct course before the month runs out. v1 is a fast income-and-expense tracker built on a generic tracker core. Success means the founder uses it as their only expense app for three consecutive months, a typical entry takes three taps or fewer, and a week of backfill takes under five minutes.

## Positioning

v1 has no technical moat; it competes on execution: noticeably faster entry, painless backfill of past days, a clean notebook-style look with readable type, no ads, and a free core that never moves behind a paywall. Longer term it becomes one personal notebook for life data (spending, workouts, habits, sleep, reading) on the same tracker core, with users voting on which tracker comes next.

## Operating Context

- Logging happens on a phone, often one-handed, either right after spending or in a batch at the weekend, filling past days.
- Fully offline: no account, no signup, no ads. Nothing financial, usage, analytics or crash related leaves the device; the only network use is an anonymous, opt-in survey vote.
- First launch is a two-step setup (language and currency, then an optional cash opening balance) that should take under a minute, with no tutorial.

## Capabilities and Constraints

- Entry needs only the amount; income or expense comes from the category; date chips and a sticky date make backfill easy.
- Multiple wallets (cash, bank, e-wallet) with transfers that never count as spending; one currency for the whole app, locked once a wallet exists.
- UI in Vietnamese and English; Vietnamese if the device locale starts with `vi`.
- Expo (React Native) app for Android and iOS; native platform chrome (tab bar, sheets, back behaviour) is kept.
- Bank sync, typed shorthand entry, social features, web version and paid tiers are out of v1.

## Brand Commitments

- Name: Trabit.
- Voice: friendly and plain, no guilt, no AI persona, sentence case, short sentences, no emoji in system copy (see `locales/CHECKLIST.md`).
- Identity: a notebook for money, not a dashboard (bullet-journal spirit carried by layout, never by handwriting fonts). The binding visual system is `_bmad-output/planning-artifacts/ux-designs/ux-tracker-app-2026-11-29/DESIGN.md`.

## Evidence on Hand

- The founder's own logging experience is first-hand.
- The "forget → fall behind → numbers drift → quit" failure chain is an unvalidated hypothesis; no user research, testimonials or metrics exist yet and none may be fabricated.

## Product Principles

1. Forgiving of gaps: catching up must never feel like a chore.
2. Speed over ceremony: the fewest taps that still produce an honest record.
3. Honest numbers: balances are derived, never faked or rounded into comfort.
4. Private by default: the data stays on the phone.
5. Calm, not gamified: no guilt, no badge counts, no confetti.

## Accessibility & Inclusion

Honour OS font scaling, 48dp minimum tap targets, screen-reader labels with role and state (amounts read with sign and currency), a 2px focus ring, and colour never the only signal.
