import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SHOP } from '../../../core/config/shop.config';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  host: { class: 'contents' },
})
export class Navbar {
  auth = inject(AuthService);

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
