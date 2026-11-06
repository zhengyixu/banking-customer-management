import { ValidatorFn } from '@angular/forms';

/**
 * TODO(you) #1: reject dates of birth younger than `years`. See docs/your-turn.md.
 * Return { minimumAge: { requiredAge: years } } when too young, and null otherwise.
 */
export function minimumAgeValidator(years: number): ValidatorFn {
  return () => null;
}
