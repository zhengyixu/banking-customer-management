import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { CustomerSummary, PagedResult } from '../customer.models';
import { CustomerService } from '../customer.service';
import { CustomerList } from './customer-list';

const page = (lastName: string): PagedResult<CustomerSummary> => ({
  items: [
    {
      id: 1,
      customerNumber: 'CUS-000001',
      firstName: 'Avery',
      lastName,
      email: 'a@example.com',
      segment: 'Retail',
      status: 'Active',
      city: 'Edison',
      state: 'NJ',
      createdAt: '2026-01-01T00:00:00Z',
    },
  ],
  totalCount: 1,
  page: 1,
  pageSize: 20,
});

describe('CustomerList', () => {
  let fixture: ComponentFixture<CustomerList>;
  let http: HttpTestingController;
  let baseUrl: string;

  // The tests drive the component through its protected state, as the template does.
  const list = () => fixture.componentInstance as unknown as {
    searchControl: { setValue(value: string): void };
    pageIndex: { (): number; set(value: number): void };
    onStatusChange(status: string): void;
  };
  const pending = () => http.match((r) => r.url === baseUrl);
  const settle = async () => {
    TestBed.tick();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [CustomerList],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    baseUrl = TestBed.inject(CustomerService).baseUrl;
    fixture = TestBed.createComponent(CustomerList);
    TestBed.tick();
  });

  afterEach(() => vi.useRealTimers());

  it('loads and renders the first page', async () => {
    const [request] = pending();
    expect(request.request.params.get('page')).toBe('1');

    request.flush(page('Carter'));
    await settle();

    expect(fixture.nativeElement.textContent).toContain('Carter, Avery');
  });

  it('cancels an older request when the filter changes', () => {
    const [first] = pending();

    list().onStatusChange('Closed');
    TestBed.tick();

    const [second] = pending();
    expect(first.cancelled).toBe(true);
    expect(second.request.params.get('status')).toBe('Closed');
  });

  it('returns to the first page when a filter changes', () => {
    pending()[0].flush(page('Carter'));
    list().pageIndex.set(3);
    TestBed.tick();
    pending()[0].flush(page('Carter'));

    list().onStatusChange('Active');
    TestBed.tick();

    expect(pending()[0].request.params.get('page')).toBe('1');
  });

  it('sends one request after typing stops', () => {
    pending()[0].flush(page('Carter'));
    vi.useFakeTimers();

    list().searchControl.setValue('c');
    vi.advanceTimersByTime(100);
    list().searchControl.setValue('ca');
    vi.advanceTimersByTime(100);
    list().searchControl.setValue('car');
    TestBed.tick();
    expect(pending()).toHaveLength(0);

    vi.advanceTimersByTime(300);
    TestBed.tick();

    const requests = pending();
    expect(requests).toHaveLength(1);
    expect(requests[0].request.params.get('search')).toBe('car');
  });

  it('shows an error when the request fails', async () => {
    pending()[0].flush(null, { status: 500, statusText: 'Server Error' });
    await settle();

    expect(fixture.nativeElement.textContent).toContain('could not be loaded');
  });

  // TODO(you) #2: remove .skip once the Segment filter exists. See docs/your-turn.md.
  it.skip('filters by segment and returns to the first page', () => {
    pending()[0].flush(page('Carter'));
    list().pageIndex.set(2);
    TestBed.tick();
    pending()[0].flush(page('Carter'));

    (list() as unknown as { onSegmentChange(segment: string): void }).onSegmentChange('Business');
    TestBed.tick();

    const { request } = pending()[0];
    expect(request.params.get('segment')).toBe('Business');
    expect(request.params.get('page')).toBe('1');
  });
});
