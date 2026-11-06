import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { vi } from 'vitest';
import { HasUnsavedChanges, unsavedChangesGuard } from './unsaved-changes.guard';

// TODO(you) #3: remove .skip once the guard is implemented. See docs/your-turn.md.
describe.skip('unsavedChangesGuard', () => {
  const run = (dirty: boolean) =>
    TestBed.runInInjectionContext(() =>
      unsavedChangesGuard(
        { hasUnsavedChanges: () => dirty } as HasUnsavedChanges,
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
        {} as RouterStateSnapshot,
      ),
    );

  afterEach(() => vi.restoreAllMocks());

  it('leaves without asking when nothing changed', () => {
    const confirm = vi.spyOn(window, 'confirm');

    expect(run(false)).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
  });

  it('stays when the user cancels', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    expect(run(true)).toBe(false);
  });

  it('leaves when the user confirms', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    expect(run(true)).toBe(true);
  });
});
