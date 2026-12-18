import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SHOP } from '../../../core/config/shop.config';
import { toSignal } from '@angular/core/rxjs-interop';
import { MetalRates } from '../../../features/catalog/models/catalog.models';
import { catchError } from 'rxjs/internal/operators/catchError';
import { of } from 'rxjs';
import { CatalogService } from '../../../features/catalog/services/catalog.service';
import { RupeesPipe } from '../../pipes/rupees.pipe';
import { SearchBox } from '../search-box/search-box';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, RupeesPipe, SearchBox],
  templateUrl: './navbar.html',
  host: { class: 'contents' },
})
export class Navbar {
  auth = inject(AuthService);
  private catalog = inject(CatalogService);

  // Today's metal rates, shown in the header (stays empty if the server is down)
  rates = toSignal<MetalRates | null>(this.catalog.rates().pipe(catchError(() => of(null))), {
    initialValue: null,
  });

  // First letter of the user's name, shown inside the round account icon
  initial = computed(() => this.auth.user()?.name?.trim().charAt(0).toUpperCase() || '?');

  menuOpen = signal(false);
  city = SHOP.city;
  shopName = SHOP.name;
  phone = SHOP.phone;
  whatsapp = SHOP.whatsapp;

  links = [
    { label: 'Home', path: '/', exact: true },
    { label: 'Shop', path: '/collections', exact: false },
    { label: 'Offers', path: '/offers', exact: false },
    { label: 'About', path: '/about', exact: false },
    { label: 'Contact', path: '/contact', exact: false },
  ];
}
