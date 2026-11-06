import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import {
  CUSTOMER_SEGMENTS,
  CUSTOMER_STATUSES,
  CustomerListQuery,
  CustomerSegment,
  CustomerStatus,
} from '../customer.models';
import { CustomerService } from '../customer.service';

@Component({
  selector: 'app-customer-list',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSortModule,
    MatTableModule,
  ],
  templateUrl: './customer-list.html',
  styleUrl: './customer-list.scss',
})
export class CustomerList {
  private readonly customers = inject(CustomerService);
  protected readonly auth = inject(AuthService);

  protected readonly columns = ['customerNumber', 'lastName', 'email', 'segment', 'status'];
  protected readonly segments = CUSTOMER_SEGMENTS;
  protected readonly statuses = CUSTOMER_STATUSES;
  protected readonly searchControl = new FormControl('', { nonNullable: true });

  // Signals hold the state of this screen.
  protected readonly segment = signal<CustomerSegment | ''>('');
  protected readonly status = signal<CustomerStatus | ''>('');
  protected readonly sort = signal<Sort>({ active: 'lastName', direction: 'asc' });
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(20);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  // RxJS shapes the typing: wait for a pause, and ignore repeats.
  private readonly search = toSignal(
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      map((term) => term.trim()),
      distinctUntilChanged(),
      tap(() => this.pageIndex.set(0)),
    ),
    { initialValue: '' },
  );

  // Any state change produces one new query...
  private readonly query = computed<CustomerListQuery>(() => ({
    search: this.search(),
    segment: this.segment(),
    status: this.status(),
    sortBy: this.sort().active,
    sortDir: this.sort().direction,
    page: this.pageIndex() + 1,
    pageSize: this.pageSize(),
  }));

  // ...and switchMap cancels the previous request, so a slow old response can't overwrite a newer one.
  private readonly result = toSignal(
    toObservable(this.query).pipe(
      tap(() => {
        this.loading.set(true);
        this.failed.set(false);
      }),
      switchMap((query) =>
        this.customers.list(query).pipe(
          catchError(() => {
            this.failed.set(true);
            return of(null);
          }),
        ),
      ),
      tap(() => this.loading.set(false)),
      takeUntilDestroyed(),
    ),
    { initialValue: null },
  );

  protected readonly rows = computed(() => this.result()?.items ?? []);
  protected readonly total = computed(() => this.result()?.totalCount ?? 0);

  protected onSegmentChange(segment: CustomerSegment | ''): void {
    this.segment.set(segment);
    this.pageIndex.set(0);
  }

  protected onStatusChange(status: CustomerStatus | ''): void {
    this.status.set(status);
    this.pageIndex.set(0);
  }

  protected onSortChange(sort: Sort): void {
    this.sort.set(sort);
    this.pageIndex.set(0);
  }

  protected onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }
}
