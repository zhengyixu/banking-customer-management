import { FormControl } from '@angular/forms';
import { minimumAgeValidator } from './customer-validators';

const yearsAgo = (years: number, extraDays = 0): string => {
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  date.setDate(date.getDate() + extraDays);
  return date.toISOString().slice(0, 10);
};

describe('minimumAgeValidator', () => {
  const validate = (value: string) => minimumAgeValidator(18)(new FormControl(value));

  it('accepts someone who turned 18 today', () => {
    expect(validate(yearsAgo(18))).toBeNull();
  });

  it('rejects someone who turns 18 tomorrow', () => {
    expect(validate(yearsAgo(18, 1))).toEqual({ minimumAge: { requiredAge: 18 } });
  });

  it('leaves an empty value to Validators.required', () => {
    expect(validate('')).toBeNull();
  });

  it('rejects garbage input', () => {
    expect(validate('garbage')).toEqual({ invalidDate: true });
  });
});
