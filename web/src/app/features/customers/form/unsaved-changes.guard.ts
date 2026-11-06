import { CanDeactivateFn } from '@angular/router';

export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

/** TODO(you) #3: ask before leaving a form with unsaved changes. See docs/your-turn.md. */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = () => true;
