import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { CustomerDetail } from '../customer.models';
import { CustomerService } from '../customer.service';
import { CustomerForm } from './customer-form';

const customer: CustomerDetail = {
  id: 7,
  customerNumber: 'CUS-000007',
  firstName: 'Avery',
  lastName: 'Carter',
  email: 'avery@example.com',
  phone: '+17325550100',
  dateOfBirth: '1980-01-15',
  segment: 'Retail',
  status: 'Active',
  addressLine: '1 Main Street',
  city: 'Edison',
  state: 'NJ',
  postalCode: '08817',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  rowVersion: 'AAAAAAAAB9E=',
};

describe('CustomerForm', () => {
  let fixture: ComponentFixture<CustomerForm>;
  let http: HttpTestingController;
  let url: string;

  const form = () =>
    fixture.componentInstance as unknown as {
      form: {
        controls: Record<string, { errors: Record<string, unknown> | null }>;
        patchValue(value: object): void;
        valid: boolean;
      };
      save(): void;
      conflict(): boolean;
      error(): string | null;
    };

  const open = async (id?: string) => {
    fixture = TestBed.createComponent(CustomerForm);
    if (id) {
      fixture.componentRef.setInput('id', id);
    }
    await fixture.whenStable();
    if (id) {
      http.expectOne(`${url}/${id}`).flush(customer);
      await fixture.whenStable();
    }
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CustomerForm],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    url = TestBed.inject(CustomerService).baseUrl;
  });

  it('does not submit an invalid form', async () => {
    await open();

    form().save();

    http.expectNone(url);
    expect(form().form.valid).toBe(false);
  });

  it('rejects a malformed ZIP code', async () => {
    await open();

    form().form.patchValue({ postalCode: 'ABC' });

    expect(form().form.controls['postalCode'].errors).toHaveProperty('pattern');
  });

  it('sends the rowVersion it loaded', async () => {
    await open('7');
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    form().save();

    const request = http.expectOne(`${url}/7`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body.rowVersion).toBe(customer.rowVersion);
    request.flush(customer);
  });

  it('offers a reload after a concurrency conflict', async () => {
    await open('7');

    form().save();
    http
      .expectOne(`${url}/7`)
      .flush(
        { detail: 'This customer was changed by someone else. Reload and try again.' },
        { status: 409, statusText: 'Conflict' },
      );

    expect(form().conflict()).toBe(true);
  });

  it('does not offer a reload for a duplicate email', async () => {
    await open('7');

    form().save();
    http
      .expectOne(`${url}/7`)
      .flush(
        { detail: 'A customer with this email already exists.' },
        { status: 409, statusText: 'Conflict' },
      );

    expect(form().conflict()).toBe(false);
    expect(form().error()).toContain('already exists');
  });

  it('shows server validation errors on the matching field', async () => {
    await open('7');

    form().save();
    http
      .expectOne(`${url}/7`)
      .flush(
        { errors: { DateOfBirth: ['Customer must be at least 18 years old.'] } },
        { status: 400, statusText: 'Bad Request' },
      );

    expect(form().form.controls['dateOfBirth'].errors).toEqual({
      server: 'Customer must be at least 18 years old.',
    });
  });
});
