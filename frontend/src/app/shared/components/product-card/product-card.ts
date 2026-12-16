import { TitleCasePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SHOP } from '../../../core/config/shop.config';
import { Product } from '../../../features/catalog/models/catalog.models';
import { RupeesPipe } from '../../pipes/rupees.pipe';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, RupeesPipe, TitleCasePipe],
  templateUrl: './product-card.html',
})
export class ProductCard {
  product = input.required<Product>();

  whatsappLink = computed(() => {
    const p = this.product();
    const text = `Hello ${SHOP.name}, I am interested in ${p.name} (${p.weight_g} g)`;
    return `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`;
  });
}
