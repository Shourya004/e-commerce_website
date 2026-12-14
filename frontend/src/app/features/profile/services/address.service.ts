import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { SKIP_CACHE } from '../../../core/interceptors/cache.interceptor';
import { Address, AddressInput } from '../models/address.model';

@Injectable({ providedIn: 'root' })
export class AddressService {
  private http = inject(HttpClient);

  // Addresses belong to one user, so we never reuse a cached copy
  private noCache = new HttpContext().set(SKIP_CACHE, true);

  list(): Observable<Address[]> {
    return this.http.get<Address[]>('/users/me/addresses', { context: this.noCache });
  }

  create(body: AddressInput): Observable<Address> {
    return this.http.post<Address>('/users/me/addresses', body);
  }

  update(id: number, body: AddressInput): Observable<Address> {
    return this.http.put<Address>(`/users/me/addresses/${id}`, body);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`/users/me/addresses/${id}`);
  }
}
