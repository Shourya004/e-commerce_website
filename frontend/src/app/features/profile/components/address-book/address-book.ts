import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Address } from '../../models/address.model';
import { AddressService } from '../../services/address.service';

@Component({
  selector: 'app-address-book',
  imports: [ReactiveFormsModule],
  templateUrl: './address-book.html',
})
export class AddressBook implements OnInit {
  private fb = inject(FormBuilder);
  private service = inject(AddressService);

  addresses = signal<Address[]>([]);
  loading = signal(true);
  listError = signal<string | null>(null);

  // null = form closed, 'new' = adding, a number = editing that address id
  editing = signal<'new' | number | null>(null);
  saving = signal(false);
  formError = signal<string | null>(null);
  confirmDeleteId = signal<number | null>(null);

  form = this.fb.nonNullable.group({
    full_name: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    line1: ['', [Validators.required]],
    line2: [''],
    city: ['', [Validators.required]],
    state: ['', [Validators.required]],
    pincode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.listError.set(null);
    this.service.list().subscribe({
      next: (list) => {
        this.addresses.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.listError.set('We could not load your addresses. Please try again.');
      },
    });
  }

  startAdd(): void {
    this.form.reset();
    this.formError.set(null);
    this.confirmDeleteId.set(null);
    this.editing.set('new');
  }

  startEdit(address: Address): void {
    this.form.reset({
      full_name: address.full_name,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2 ?? '',
      city: address.city,
      state: address.state,
      pincode: address.pincode,
    });
    this.formError.set(null);
    this.confirmDeleteId.set(null);
    this.editing.set(address.id);
  }

  cancel(): void {
    this.editing.set(null);
  }

  save(): void {
    const target = this.editing();
    if (target === null) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.formError.set(null);

    const body = this.form.getRawValue();
    const request$ =
      target === 'new' ? this.service.create(body) : this.service.update(target, body);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.editing.set(null);
        this.load(); // fetch the fresh list
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.formError.set(
          err.status === 0
            ? 'Cannot reach the server. Please try again in a moment.'
            : 'We could not save this address. Please check it and try again.',
        );
      },
    });
  }

  askDelete(id: number): void {
    this.confirmDeleteId.set(id);
  }

  confirmDelete(id: number): void {
    this.service.remove(id).subscribe({
      next: () => {
        this.confirmDeleteId.set(null);
        this.load();
      },
      error: () => {
        this.confirmDeleteId.set(null);
        this.listError.set('We could not delete this address. Please try again.');
      },
    });
  }

  // Used by the template to show a red message once a box was touched
  invalid(name: string): boolean {
    const control = this.form.get(name);
    return !!control && control.touched && control.invalid;
  }
}
