import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { BehaviorSubject, EMPTY, catchError, combineLatest, map, of, switchMap, tap } from 'rxjs';

import { ProductCard } from '../../shared/components/product-card/product-card';
import { RupeesPipe } from '../../shared/pipes/rupees.pipe';
import { Category, MetalRates, ProductPage, ProductQuery } from '../catalog/models/catalog.models';
import { CatalogService } from '../catalog/services/catalog.service';

// What the address bar says (all optional)
interface Filters {
  category: string;
  metal: string;
  q: string;
  price: string;
  sort: string;
  page: number;
  inStock: boolean;
}

interface PriceRange {
  key: string;
  label: string;
  min?: number;
  max?: number;
}

@Component({
  selector: 'app-collections',
  imports: [ProductCard, RupeesPipe],
  templateUrl: './collections.html',
})
export class Collections {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private catalog = inject(CatalogService);
  private document = inject(DOCUMENT);
  private retry = new BehaviorSubject(0);

  readonly pageSize = 8;

  readonly priceRanges: PriceRange[] = [
    { key: '', label: 'All price ranges' },
    { key: 'under-50k', label: 'Under ₹50,000', max: 50000 },
    { key: '50k-1l', label: '₹50,000 – ₹1,00,000', min: 50000, max: 100000 },
    { key: '1l-2l', label: '₹1,00,000 – ₹2,00,000', min: 100000, max: 200000 },
    { key: 'above-2l', label: 'Above ₹2,00,000', min: 200000 },
  ];

  readonly metals = [
    { value: '', label: 'All' },
    { value: 'gold', label: 'Gold' },
    { value: 'silver', label: 'Silver' },
    { value: 'platinum', label: 'Platinum' },
  ];

  readonly sorts = [
    { value: 'newest', label: 'Newest first' },
    { value: 'price_asc', label: 'Price: low to high' },
    { value: 'price_desc', label: 'Price: high to low' },
  ];

  // The current filters, always in sync with the address bar
  filters = toSignal(this.route.queryParamMap.pipe(map((p) => this.readFilters(p))), {
    initialValue: this.readFilters(this.route.snapshot.queryParamMap),
  });

  categories = toSignal(this.catalog.categories().pipe(catchError(() => of([] as Category[]))), {
    initialValue: [] as Category[],
  });
  rates = toSignal<MetalRates | null>(this.catalog.rates().pipe(catchError(() => of(null))), {
    initialValue: null,
  });

  state = signal<'loading' | 'ready' | 'error'>('loading');
  result = signal<ProductPage | null>(null);
  filtersOpen = signal(false);

  allCount = computed(() => this.categories().reduce((n, c) => n + (c.product_count ?? 0), 0));

  totalPages = computed(() => {
    const r = this.result();
    return r ? Math.max(1, Math.ceil(r.total / r.limit)) : 1;
  });

  // Up to 5 page buttons around the current page
  pageNumbers = computed(() => {
    const total = this.totalPages();
    const start = Math.max(1, Math.min(this.filters().page - 2, total - 4));
    const end = Math.min(total, start + 4);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  });

  // How many filters from the panel are switched on (shows a dot on phones)
  activeFilterCount = computed(() => {
    const f = this.filters();
    return [f.metal, f.price, f.inStock ? 'x' : '', f.sort !== 'newest' ? 'x' : ''].filter(Boolean)
      .length;
  });

  hasFilters = computed(() => {
    const f = this.filters();
    return !!(f.category || f.q) || this.activeFilterCount() > 0;
  });

  constructor() {
    // Whenever the address bar changes (or Retry is pressed), load the products again
    combineLatest([this.route.queryParamMap, this.retry])
      .pipe(
        tap(() => this.state.set('loading')),
        switchMap(([params]) =>
          this.catalog.products(this.toQuery(this.readFilters(params))).pipe(
            catchError(() => {
              this.state.set('error');
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((page) => {
        this.result.set(page);
        this.state.set('ready');
      });
  }

  // ---- actions: each one only changes the address bar ----

  setCategory(slug: string): void {
    this.go({ category: slug || null, page: null });
  }
  setMetal(value: string): void {
    this.go({ metal: value || null, page: null });
  }
  setPrice(key: string): void {
    this.go({ price: key || null, page: null });
  }
  setSort(value: string): void {
    this.go({ sort: value === 'newest' ? null : value, page: null });
  }
  toggleStock(): void {
    this.go({ in_stock: this.filters().inStock ? null : 'true', page: null });
  }
  search(text: string): void {
    this.go({ q: text.trim() || null, page: null });
  }
  goToPage(n: number): void {
    if (n < 1 || n > this.totalPages()) return;
    this.go({ page: n === 1 ? null : n });
    this.document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
  }
  reset(): void {
    this.filtersOpen.set(false);
    this.router.navigate([], { relativeTo: this.route }); // no query params = everything cleared
  }
  retryLoad(): void {
    this.retry.next(this.retry.value + 1);
  }

  // ---- helpers ----

  private go(changes: Record<string, string | number | null>): void {
    // "merge" keeps the other filters, and null removes a parameter
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: changes,
      queryParamsHandling: 'merge',
    });
  }

  private readFilters(p: ParamMap): Filters {
    return {
      category: p.get('category') ?? '',
      metal: p.get('metal') ?? '',
      q: p.get('q') ?? '',
      price: p.get('price') ?? '',
      sort: p.get('sort') ?? 'newest',
      page: Math.max(Number(p.get('page')) || 1, 1),
      inStock: p.get('in_stock') === 'true',
    };
  }

  private toQuery(f: Filters): ProductQuery {
    const range = this.priceRanges.find((r) => r.key === f.price);
    return {
      category: f.category,
      metal: f.metal,
      q: f.q,
      min_price: range?.min,
      max_price: range?.max,
      in_stock: f.inStock || undefined,
      sort: f.sort as ProductQuery['sort'],
      page: f.page,
      limit: this.pageSize,
    };
  }
}
