import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  CUSTOMER_SEGMENTS,
  CUSTOMER_STATUSES,
  CustomerDetail,
  CustomerSegment,
  CustomerStatus,
} from '../customer.models';
import { CustomerService } from '../customer.service';
import { minimumAgeValidator } from './customer-validators';
import { HasUnsavedChanges } from './unsaved-changes.guard';

@Component({
  selector: 'app-customer-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
  ],
  templateUrl: './customer-form.html',
})
export class CustomerForm implements OnInit, HasUnsavedChanges {
  private readonly customers = inject(CustomerService);
  private readonly router = inject(Router);

  /** Bound from the :id route parameter. Empty when creating a customer. */
  readonly id = input<string>();

  protected readonly segments = CUSTOMER_SEGMENTS;
  protected readonly statuses = CUSTOMER_STATUSES;
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly conflict = signal(false);
  private readonly rowVersion = signal<string | undefined>(undefined);

  protected readonly form = inject(NonNullableFormBuilder).group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9]{10,15}$/)]],
    dateOfBirth: ['', [Validators.required, minimumAgeValidator(18)]],
    segment: ['Retail' as CustomerSegment, Validators.required],
    status: ['Active' as CustomerStatus, Validators.required],
    addressLine: ['', [Validators.required, Validators.maxLength(200)]],
    city: ['', [Validators.required, Validators.maxLength(100)]],
    state: ['', [Validators.required, Validators.pattern(/^[A-Z]{2}$/)]],
    postalCode: ['', [Validators.required, Validators.pattern(/^[0-9]{5}(-[0-9]{4})?$/)]],
  });

  ngOnInit(): void {
    this.load();
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  protected load(): void {
    const id = this.id();
    if (!id) {
      return;
    }

    this.loading.set(true);
    this.conflict.set(false);
    this.error.set(null);
    this.customers
      .get(Number(id))
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (customer) => this.fill(customer),
        error: () => this.error.set('This customer could not be loaded.'),
      });
  }

  protected save(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    const id = this.id();
    const input = { ...this.form.getRawValue(), rowVersion: this.rowVersion() };
    const request = id ? this.customers.update(Number(id), input) : this.customers.create(input);

    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (customer) => {
        this.form.markAsPristine();
        void this.router.navigate(['/customers', customer.id]);
      },
      error: (error: HttpErrorResponse) => this.handleError(error),
    });
  }

  private fill(customer: CustomerDetail): void {
    this.rowVersion.set(customer.rowVersion);
    this.form.reset({
      firstName: customer.firstName,
      lastName: customer.lastName,
      email: customer.email,
      phone: customer.phone,
      dateOfBirth: customer.dateOfBirth,
      segment: customer.segment,
      status: customer.status,
      addressLine: customer.addressLine,
      city: customer.city,
      state: customer.state,
      postalCode: customer.postalCode,
    });
  }

  private handleError(error: HttpErrorResponse): void {
    if (error.status === 409) {
      const detail: string = error.error?.detail ?? 'This save conflicts with existing data.';
      this.error.set(detail);
      this.conflict.set(detail.includes('changed by someone else'));
      return;
    }

    if (error.status === 400 && error.error?.errors) {
      this.showServerErrors(error.error.errors);
      return;
    }

    this.error.set('The customer could not be saved. Please try again.');
  }

  /** Keeps server rules visible next to the field, for checks the client doesn't repeat. */
  private showServerErrors(errors: Record<string, string[]>): void {
    const unmatched: string[] = [];
    for (const [field, messages] of Object.entries(errors)) {
      const name = field.charAt(0).toLowerCase() + field.slice(1);
      const control = this.form.get(name);
      if (control) {
        control.setErrors({ server: messages[0] });
        control.markAsTouched();
      } else {
        unmatched.push(...messages);
      }
    }
    this.error.set(unmatched.length ? unmatched.join(' ') : 'Please fix the highlighted fields.');
  }
}
