import { DOCUMENT } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SHOP } from '../../core/config/shop.config';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { RupeesPipe } from '../../shared/pipes/rupees.pipe';
import { Category, MetalRates, Product } from '../catalog/models/catalog.models';
import { CatalogService } from '../catalog/services/catalog.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink, ProductCard, RupeesPipe],
  templateUrl: './home.html',
})
export class Home implements OnInit {
  private catalog = inject(CatalogService);
  private document = inject(DOCUMENT);

  readonly shop = SHOP;
  readonly whatsappLink = `https://wa.me/${SHOP.whatsapp}`;
  readonly guarantees = [
    {
      icon: 'verified',
      title: '100% hallmarked & certified',
      text: 'Every piece carries an authentic BIS hallmark, and diamonds come with independent certificates. We encourage you to verify at any government hallmarking centre.',
    },
    {
      icon: 'receipt_long',
      title: 'Transparent pricing',
      text: 'Every invoice itemises the exact weight, stone value, current gold rate and making charges. No bundle pricing tricks and no hidden costs.',
    },
    {
      icon: 'autorenew',
      title: 'Lifetime exchange & polish',
      text: `Enjoy complimentary cleaning and polishing whenever you visit our ${SHOP.city} studio, with lifetime exchange at transparent market rates.`,
    },
  ];

  categories = signal<Category[]>([]);
  newArrivals = signal<Product[]>([]);
  featured = signal<Product | null>(null);
  rates = signal<MetalRates | null>(null);
  loadingArrivals = signal(true);
  failed = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loadingArrivals.set(true);
    this.failed.set(false);

    this.catalog.categories().subscribe({
      next: (list) => this.categories.set(list),
      error: () => this.failed.set(true),
    });

    this.catalog.products({ new: true, limit: 4 }).subscribe({
      next: (page) => {
        this.newArrivals.set(page.items);
        this.loadingArrivals.set(false);
      },
      error: () => {
        this.loadingArrivals.set(false);
        this.failed.set(true);
      },
    });

    this.catalog.products({ featured: true, limit: 1 }).subscribe({
      next: (page) => this.featured.set(page.items[0] ?? null),
    });

    this.catalog.rates().subscribe({ next: (r) => this.rates.set(r) });
  }

  scrollTo(id: string): void {
    this.document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }
}
