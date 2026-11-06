export type CustomerStatus = 'Active' | 'Suspended' | 'Closed';
export type CustomerSegment = 'Retail' | 'Business' | 'Private';

export const CUSTOMER_STATUSES: CustomerStatus[] = ['Active', 'Suspended', 'Closed'];
export const CUSTOMER_SEGMENTS: CustomerSegment[] = ['Retail', 'Business', 'Private'];

export interface CustomerSummary {
  id: number;
  customerNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  segment: CustomerSegment;
  status: CustomerStatus;
  city: string;
  state: string;
  createdAt: string;
}

export interface CustomerInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  segment: CustomerSegment;
  status: CustomerStatus;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  rowVersion?: string;
}

export interface CustomerDetail extends CustomerInput {
  id: number;
  customerNumber: string;
  createdAt: string;
  updatedAt: string;
  rowVersion: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface CustomerListQuery {
  search: string;
  segment: CustomerSegment | '';
  status: CustomerStatus | '';
  sortBy: string;
  sortDir: 'asc' | 'desc' | '';
  page: number;
  pageSize: number;
}
