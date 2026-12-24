import {
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import {
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  switchMap,
  tap,
} from 'rxjs';

import { Product } from '../../../features/catalog/models/catalog.models';
import { CatalogService } from '../../../features/catalog/services/catalog.service';
import { RupeesPipe } from '../../pipes/rupees.pipe';

@Component({
  selector: 'app-search-box',
  imports: [RouterLink, RupeesPipe],
  templateUrl: './search-box.html',
})
export class SearchBox {
  private catalog = inject(CatalogService);
  private router = inject(Router);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  private typed = new Subject<string>();

  // Two search boxes exist (desktop and phone menu), so each needs its own id prefix
  idPrefix = input('search');
  // Tells the navbar to close the phone menu after a search
  searched = output<void>();

  query = signal('');
  open = signal(false);
  loading = signal(false);
  suggestions = signal<Product[]>([]);
  active = signal(-1);

  showList = computed(() => this.open() && this.query().trim().length >= 2);

  constructor() {
    // Wait until the person pauses typing, then ask the backend for matches
    this.typed
      .pipe(
        map((v) => v.trim()),
        debounceTime(250),
        distinctUntilChanged(),
        tap((q) => this.loading.set(q.length >= 2)),
        switchMap((q) =>
          q.length < 2
            ? of(null)
            : this.catalog.products({ q, limit: 5 }).pipe(catchError(() => of(null))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((page) => {
        this.loading.set(false);
        this.suggestions.set(page?.items ?? []);
        this.active.set(-1);
      });
  }

  onInput(value: string): void {
    this.query.set(value);
    this.open.set(true);
    this.typed.next(value);
  }

  onKey(e: KeyboardEvent): void {
    const list = this.suggestions();
    if (e.key === 'ArrowDown' && list.length) {
      e.preventDefault();
      this.open.set(true);
      this.active.set((this.active() + 1) % list.length);
    } else if (e.key === 'ArrowUp' && list.length) {
      e.preventDefault();
      this.active.set((this.active() - 1 + list.length) % list.length);
    } else if (e.key === 'Enter') {
      const chosen = list[this.active()];
      if (this.showList() && chosen) {
        e.preventDefault(); // open the highlighted piece instead of searching
        this.router.navigate(['/product', chosen.slug]);
        this.reset();
      }
      // with nothing highlighted, the form's submit() runs
    } else if (e.key === 'Escape') {
      this.close();
    }
  }

  submit(): void {
    const q = this.query().trim();
    if (!q) return;
    this.router.navigate(['/collections'], { queryParams: { q } });
    this.close();
    this.box().nativeElement.blur();
    this.searched.emit();
  }

  close(): void {
    this.open.set(false);
    this.active.set(-1);
  }

  // After opening a piece: clear everything and tell the navbar
  reset(): void {
    this.close();
    this.query.set('');
    this.suggestions.set([]);
    this.box().nativeElement.value = '';
    this.searched.emit();
  }

  // A click anywhere outside the search box closes the list
  @HostListener('document:click', ['$event'])
  onDocumentClick(e: MouseEvent): void {
    if (!this.host.nativeElement.contains(e.target as Node)) this.close();
  }
}
