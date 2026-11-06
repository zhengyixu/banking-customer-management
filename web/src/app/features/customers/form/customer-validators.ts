import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function minimumAgeValidator(years: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;

    // Don't validate if empty, let Validators.required handle it
    if (!value) return null;

    // Check for invalid date string format
    const dateOfBirth = new Date(value);
    if (isNaN(dateOfBirth.getTime())) {
      return { invalidDate: true };
    }

    const minimumAgeDate = new Date(dateOfBirth);
    minimumAgeDate.setFullYear(dateOfBirth.getFullYear() + years);

    const today = new Date();

    const isYounger = today < minimumAgeDate;

    return isYounger ? { minimumAge: { requiredAge: years } } : null;
  };
}
