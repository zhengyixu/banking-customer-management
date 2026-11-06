# Your turn: three Angular exercises

The app runs without these, but finish them before making the repository public.
Run `npm test` from `web/` as you go. Each task has a skipped test: remove `.skip` first
and work until it passes.

## 1. Minimum age validator (Reactive Forms)

File: `web/src/app/features/customers/form/customer-validators.ts`
Test: `customer-validators.spec.ts`

Return a function that takes an `AbstractControl`. It should return
`{ minimumAge: { requiredAge: years } }` if the person is too young, and `null` otherwise.

Hints:
- Return `null` for an empty value, because `Validators.required` already handles that.
- Don't just divide milliseconds by a year. Leap years will make the birthday wrong.
- The value is a `YYYY-MM-DD` string, and `new Date('2008-11-06')` parses as UTC midnight.

Interview angle: why check this on both the client and the server?

## 2. Segment filter (Signals + RxJS)

Files: `web/src/app/features/customers/list/customer-list.ts` and `.html`, `customer.models.ts`
Test: `customer-list.spec.ts`

The API already accepts `?segment=Business`. Add a `segment` signal and an
`onSegmentChange` method, include it in the `query` computed and `CustomerListQuery`,
and add a `mat-select` next to Status. `CUSTOMER_SEGMENTS` already exists.

Hint: copy how Status works, including the page reset.

Interview angle: why does nothing else need to change for the request to be sent,
and what would go wrong with `mergeMap` instead of `switchMap`?

## 3. Unsaved changes guard (Router)

File: `web/src/app/features/customers/form/unsaved-changes.guard.ts`
Test: `unsaved-changes.guard.spec.ts`

Ask for confirmation with `window.confirm` when `component.hasUnsavedChanges()` is true.
Return the answer, and return `true` without asking when nothing changed.

The guard is already attached to the routes. Try it after saving a customer too: `save()`
marks the form pristine first, and you should be able to explain why that order matters.

Interview angle: what's the difference between `canActivate` and `canDeactivate`?
