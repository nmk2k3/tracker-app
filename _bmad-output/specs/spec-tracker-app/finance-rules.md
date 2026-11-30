# Finance Rules

| Rule | Behaviour | v1? |
|---|---|---|
| Wallets | Each wallet keeps its own balance, and wallets roll up into a total. Money left = sum of wallet balances. | Yes (CAP-4, CAP-7) |
| Archiving | A wallet can be archived only at a 0 balance and its balance stays 0 while archived. | Yes (CAP-4) |
| Opening balance | When starting a wallet, the user sets a start date and an opening balance (≥ 0 in v1). | Yes (CAP-4) |
| Transfers | A transfer between wallets is not income or expense. | Yes (CAP-5) |
| Income or expense | Inferred from the entry's category. A category's type is fixed at creation; an entry saved without a category files under "Other" (expense). | Yes (CAP-1, CAP-6) |
| Reconciliation | The user enters the real balance, the app shows the difference, and the user can log the difference as an "unknown" entry. | No (SHOULD) |
| Estimated entries | An entry can be marked as estimated. | No (COULD) |
