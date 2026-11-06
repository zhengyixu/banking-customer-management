import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CustomerDetail,
  CustomerInput,
  CustomerListQuery,
  CustomerSummary,
  PagedResult,
} from './customer.models';

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly http = inject(HttpClient);
  readonly baseUrl = `${environment.apiUrl}/api/customers`;

  list(query: CustomerListQuery): Observable<PagedResult<CustomerSummary>> {
    // Empty filters are left out, so the API sees only what the user chose.
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== '') {
        params = params.set(key, value);
      }
    }
    return this.http.get<PagedResult<CustomerSummary>>(this.baseUrl, { params });
  }

  get(id: number): Observable<CustomerDetail> {
    return this.http.get<CustomerDetail>(`${this.baseUrl}/${id}`);
  }

  create(input: CustomerInput): Observable<CustomerDetail> {
    return this.http.post<CustomerDetail>(this.baseUrl, input);
  }

  update(id: number, input: CustomerInput): Observable<CustomerDetail> {
    return this.http.put<CustomerDetail>(`${this.baseUrl}/${id}`, input);
  }

  close(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
