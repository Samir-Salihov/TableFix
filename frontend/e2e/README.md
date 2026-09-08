# E2E test data

## Fixture

`fixtures/test_leads.xlsx` — columns `ID`, `ФИО`, `Почта`:

| Row | Email | Expected |
|-----|-------|----------|
| Valid gmail ×3 | ivan.petrov@gmail.com, maria.sidorova@gmail.com, alex.kuznetsov@gmail.com | kept |
| Non-gmail | user@company.com, user@mail.ru | removed |
| Junk | test@gmail.com | removed |
| Duplicate | ivan.petrov@gmail.com (row 6) | removed |

## Admin user for admin-panel tests

After registering `e2e@test.com`:

```sql
UPDATE users SET role = 'admin' WHERE email = 'e2e@test.com';
```
