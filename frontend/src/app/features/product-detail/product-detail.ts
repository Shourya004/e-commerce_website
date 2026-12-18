import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BehaviorSubject, EMPTY, catchError, combineLatest, map, switchMap, tap } from 'rxjs';

import { SHOP } from '../../core/config/shop.config';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { RupeesPipe } from '../../shared/pipes/rupees.pipe';
import { Product } from '../catalog/models/catalog.models';
import { CatalogService } from '../catalog/services/catalog.service';

// How pure each metal grade is
const FINENESS: Record<string, string> = {
  'gold-24K': '99.9%',
  'gold-22K': '91.6%',
  'gold-18K': '75.0%',
  'gold-14K': '58.5%',
  'silver-925': '92.5%',
  'platinum-950': '95.0%',
};

@Component({
  selector: 'app-product-detail',
  imports: [RouterLink, ProductCard, RupeesPipe],
  templateUrl: './product-detail.html',
})
export class ProductDetail {
  private route = inject(ActivatedRoute);
  private catalog = inject(CatalogService);
  private title = inject(Title);
  private document = inject(DOCUMENT);
  private retry = new BehaviorSubject(0);

  readonly shop = SHOP;

  state = signal<'loading' | 'ready' | 'notfound' | 'error'>('loading');
  product = signal<Product | null>(null);
  related = signal<Product[]>([]);

  activeImage = signal(0);
  zoomed = signal(false);
  zoomOrigin = signal('50% 50%');

  // Check these promises with the shop owner and edit the wording to match the real policy.
  readonly policies = [
    {
      icon: 'local_shipping',
      title: 'Insured delivery',
      text: `Insured courier delivery in ${SHOP.city}, packed in a tamper-proof seal.`,
    },
    {
      icon: 'published_with_changes',
      title: 'Exchange & buyback',
      text: `Exchange and buyback at transparent market rates at our ${SHOP.city} studio. A weighment slip comes with every purchase.`,
    },
    {
      icon: 'assignment_turned_in',
      title: 'Certified quality',
      text: 'Gold pieces carry the BIS hallmark with a unique HUID, and diamonds come with an independent certificate.',
    },
  ];

  purityLabel = computed(() => {
    const p = this.product();
    if (!p) return '';
    const fineness = FINENESS[`${p.metal}-${p.purity}`];
    return fineness ? `${p.purity} (${fineness} pure)` : p.purity;
  });

  whatsappLink = computed(() => {
    const p = this.product();
    if (!p) return '';
    const price = new RupeesPipe().transform(p.price);
    const text = p.in_stock
      ? `Hello ${SHOP.name}, I would like to order ${p.name} (${p.weight_g} g, ${price}).`
      : `Hello ${SHOP.name}, is ${p.name} available? I would like to know when it is back in stock.`;
    return `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`;
  });

  constructor() {
    // Load again whenever the slug in the address changes (or Retry is pressed)
    combineLatest([this.route.paramMap.pipe(map((p) => p.get('slug') ?? '')), this.retry])
      .pipe(
        tap(() => {
          this.state.set('loading');
          this.activeImage.set(0);
          this.zoomed.set(false);
          this.related.set([]);
        }),
        switchMap(([slug]) =>
          this.catalog.product(slug).pipe(
            catchError((err: HttpErrorResponse) => {
              this.state.set(err.status === 404 ? 'notfound' : 'error');
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((product) => {
        this.product.set(product);
        this.state.set('ready');
        this.title.setTitle(`${product.name} | ${SHOP.name}`);
        this.document.defaultView?.scrollTo({ top: 0 });
        this.loadRelated(product);
      });
  }

  retryLoad(): void {
    this.retry.next(this.retry.value + 1);
  }

  // ---- image zoom ----

  // Mouse: zoom while hovering. Touch: tap to zoom in and out, drag to move around.
  onEnter(e: PointerEvent): void {
    if (e.pointerType === 'mouse') this.zoomed.set(true);
  }
  onLeave(e: PointerEvent): void {
    if (e.pointerType === 'mouse') this.zoomed.set(false);
  }
  onMove(e: PointerEvent): void {
    if (this.zoomed()) this.setOrigin(e);
  }
  onTap(e: MouseEvent): void {
    if ((e as PointerEvent).pointerType === 'mouse') return;
    this.zoomed.update((z) => !z);
    this.setOrigin(e);
  }

  // Keyboard: Enter or Space turns zoom on and off
  toggleZoom(): void {
    this.zoomed.update((z) => !z);
    this.zoomOrigin.set('50% 50%');
  }

  private setOrigin(e: MouseEvent): void {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 100;
    const y = ((e.clientY - box.top) / box.height) * 100;
    this.zoomOrigin.set(`${x}% ${y}%`);
  }

  selectImage(i: number): void {
    this.activeImage.set(i);
    this.zoomed.set(false);
  }

  private loadRelated(p: Product): void {
    this.catalog.products({ category: p.category.slug, limit: 5 }).subscribe({
      next: (page) => {
        if (this.product()?.id !== p.id) return; // user already moved on
        this.related.set(page.items.filter((i) => i.id !== p.id).slice(0, 4));
      },
    });
  }
}
