# Strings review checklist

Run through this list for every new or changed string in `vi.json` and `en.json`. The rules come from the Voice and Tone section of `EXPERIENCE.md` (UX-DR32) and from AD-12 in the architecture spine.

## Voice and tone

- [ ] **Friendly and plain.** It reads like a helpful note, not a system message. "Đã lưu" / "Saved", not "Giao dịch đã được lưu thành công".
- [ ] **No guilt.** Nudge without blame. "Hôm qua chưa có khoản nào, ghi bù không?" / "Nothing logged yesterday. Add it now?", never "You missed 3 days!".
- [ ] **No AI persona or character voice.** The app does not talk about itself as "I" or play a character.
- [ ] **Sentence case.** Only the first word and proper nouns are capitalised. No all caps.
- [ ] **Short.** One idea per sentence. Labels are a word or two, toasts fit on one line.
- [ ] **No emoji and no exclamation stacks** in system copy.
- [ ] **No jargon.** No accounting terms ("ghi nợ", "debit/credit") or developer terms ("null", "sync error", "database").
- [ ] **Empty states say what's missing and offer one action.** "Chưa có khoản nào trong tháng này." / "No entries this month yet.", never a blank screen or "No data".

## Both languages

- [ ] The string exists in **both** `vi.json` and `en.json` with the same key (`npm run check:locales` enforces parity).
- [ ] Each language is written natively, not translated word for word. Vietnamese is the primary voice.
- [ ] Both versions pass every Voice and tone item above.

## Keys

- [ ] The key is namespaced by its owning module: `core.*`, `finance.*` or `survey.*`.
- [ ] Error codes returned by commands reuse the same namespace (`finance.walletBeforeStart`).
- [ ] Code calls `t('…')` with a literal key wherever possible, so `src/platform/i18n/keys.test.ts` can check it exists.
- [ ] Plurals use `_one` and `_other` suffixes in **both** files, even though Vietnamese has one plural form, because i18next falls back to one/other rules when Hermes lacks `Intl.PluralRules`.
- [ ] Interpolated values use `{{name}}` placeholders. Never build sentences by concatenating translated fragments.

## Numbers and dates

- [ ] Money and dates are never written into a string. Format them with `formatMoney` and `formatDate` from `platform/format` and pass them as interpolation values.
- [ ] Screen-reader text for amounts uses the `spoken` variant ("chi 35.000 đồng"), so the sign and currency are read aloud.
