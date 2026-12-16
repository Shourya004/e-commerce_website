import { Pipe, PipeTransform } from '@angular/core';

// Shows 125000 as "₹1,25,000" (Indian number style)
@Pipe({ name: 'rupees' })
export class RupeesPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value === null || value === undefined) return '';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(value);
  }
}
