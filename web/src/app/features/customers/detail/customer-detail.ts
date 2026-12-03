import { httpResource } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { CustomerDetail as Customer } from '../customer.models';
import { CustomerService } from '../customer.service';

@Component({
  selector: 'app-customer-detail',
  imports: [DatePipe, RouterLink, MatButtonModule, MatCardModule, MatProgressBarModule],
  templateUrl: './customer-detail.html',
  styleUrl: './customer-detail.scss',
})
export class CustomerDetail {
  private readonly customers = inject(CustomerService);
  protected readonly auth = inject(AuthService);

  /** Bound from the :id route parameter. */
  readonly id = input.required<string>();

  // httpResource refetches by itself whenever the id signal changes.
  protected readonly customer = httpResource<Customer>(
    () => `${this.customers.baseUrl}/${this.id()}`,
  );
  protected readonly closing = signal(false);
  protected readonly closeFailed = signal(false);

  protected close(): void {
    if (!window.confirm('Close this customer? The record is kept with status Closed.')) {
      return;
    }

    this.closing.set(true);
    this.closeFailed.set(false);
    this.customers.close(Number(this.id())).subscribe({
      next: () => {
        this.closing.set(false);
        this.customer.reload();
      },
      error: () => {
        this.closing.set(false);
        this.closeFailed.set(true);
      },
    });
  }
}
