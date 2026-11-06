import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CustomerService } from './customer.service';

describe('CustomerService', () => {
  it('leaves empty filters out of the query string', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(CustomerService);
    const http = TestBed.inject(HttpTestingController);

    service
      .list({
        search: '',
        segment: 'Retail',
        status: 'Active',
        sortBy: 'email',
        sortDir: '',
        page: 2,
        pageSize: 10,
      })
      .subscribe();

    const { request } = http.expectOne((r) => r.url === service.baseUrl);
    expect(request.params.keys().sort()).toEqual([
      'page',
      'pageSize',
      'segment',
      'sortBy',
      'status',
    ]);
    expect(request.params.get('page')).toBe('2');
  });
});
