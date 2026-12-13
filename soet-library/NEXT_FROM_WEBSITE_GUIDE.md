# Next App Migration Guide (Using Website Flask Code)

This guide maps the old Flask implementation in `website/` to the Next.js implementation in `soet-library/` so we can continue feature parity work without guessing.

## 1) QR Scanner Flow Mapping

Old Flask reference:
- `website/routes/transactions.py` (`scan_qr`, `scan_result`)
- `website/templates/transactions/scan_qr.html`
- `website/utils/qr_generator.py` (`parse_qr_payload`)

Next.js target:
- `src/app/(authenticated)/transactions/scan/page.tsx`
- `src/lib/qr/payload.ts`
- `src/lib/qr/navigation.ts`
- `src/app/(public)/qr-test/page.tsx`

Rule mapping:
- Issue QR (`book + student`) -> `/transactions/issue?book_id=...&student_key=...`
- Return account QR (`student/user`) -> `/transactions/return?student_key=...`
- Transaction QR -> `/transactions/return?transaction_id=...`
- Book QR -> `/books/<book_id>`
- Unknown payload -> fallback `/books/<raw>`

## 2) Issue Workflow Mapping

Old Flask reference:
- `website/routes/transactions.py` (`issue_book`, `search_students`)
- `website/templates/transactions/issue.html`

Next.js target:
- `src/app/(authenticated)/transactions/issue/IssueBookForm.tsx`
- `src/app/api/transactions/students/search/route.ts`

Parity checklist:
- Borrower search must include roles: `student`, `user`, `faculty`, `librarian`, `admin`.
- `book_id` query preselects book.
- `student_key` query pre-fills and auto-selects borrower.
- Labels should stay borrower/account-neutral (not student-only wording).

## 3) Return Workflow Mapping

Old Flask reference:
- `website/routes/transactions.py` (`return_book`)
- `website/templates/transactions/return.html`

Next.js target:
- `src/app/(authenticated)/transactions/return/page.tsx`
- `src/app/(authenticated)/transactions/return/ReturnBookForm.tsx`
- `src/app/api/transactions/active/route.ts`

Parity checklist:
- `transaction_id` query should preselect one transaction.
- `student_key` query should filter active transactions for account-level return.
- Return all for one account should remain staff-only via middleware/API role checks.

## 4) Profile Return QR Mapping

Old Flask reference:
- `website/routes/auth.py` (`profile`)
- `website/templates/auth/profile.html`
- `website/utils/qr_generator.py` (`build_signed_return_qr_payload`)

Next.js target:
- `src/app/(authenticated)/auth/profile/page.tsx`
- `src/lib/qr/payload.ts` (`buildReturnQrPayload`)

Parity checklist:
- Generate account return QR for all roles.
- Include `StudentID` and `UserID` aliases in payload for compatibility.
- Keep user-facing text account-neutral.

## 5) Auth and Role Guard Mapping

Old Flask behavior:
- Endpoint-level checks in route handlers.

Next.js behavior:
- `src/middleware.ts` for route gating.
- Public debug utility page at `/qr-test` for route-resolution testing.

Guard rules to keep:
- Public routes only for auth/info/testing pages.
- Staff-only for `/transactions/issue`, `/transactions/return`, reports.
- Scanner can be broader, but destination routes enforce final permissions.

## 6) Testing Strategy (Recommended)

Now available:
- `playwright.config.ts`
- `e2e/qr-routing.spec.ts`

Run:
- `npm run test:e2e`
- `npm run test:e2e -- --list`

If tests fail locally:
1. Install deps in `soet-library`: `npm install`
2. Install Playwright browser: `npx playwright install chromium`
3. Ensure app starts on port `5000`

## 7) Next Work Queue

1. Keep one scanner implementation path (avoid duplicate route logic in multiple scanner components).
2. Add API/integration tests for `src/lib/qr/navigation.ts` edge payloads.
3. Verify all generated QR payloads from profile/book/transaction pages match parser aliases.
4. Add signed payload validation path when a shared HMAC secret is configured in Next.
