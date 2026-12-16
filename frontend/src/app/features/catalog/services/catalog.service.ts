import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Category, MetalRates, Product, ProductPage, ProductQuery } from '../models/catalog.models';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private http = inject(HttpClient);

  // GET reads go through the cache interceptor, so repeated calls are fast

  products(query: ProductQuery = {}): Observable<ProductPage> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return this.http.get<ProductPage>('/products', { params });
  }

  product(slug: string): Observable<Product> {
    return this.http.get<Product>(`/products/${slug}`);
  }

  categories(): Observable<Category[]> {
    return this.http.get<Category[]>('/categories');
  }

  rates(): Observable<MetalRates> {
    return this.http.get<MetalRates>('/rates');
  }
}
