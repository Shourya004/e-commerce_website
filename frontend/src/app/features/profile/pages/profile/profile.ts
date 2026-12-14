import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { AuthService } from '../../../../core/services/auth.service';
import { ProfileService } from '../../services/profile.service';
import { AddressBook } from '../../components/address-book/address-book';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, AddressBook],
  templateUrl: './profile.html',
})
export class Profile {
  private fb = inject(FormBuilder);
  private profileService = inject(ProfileService);
  auth = inject(AuthService);

  saving = signal(false);
  saved = signal(false);
  errorMessage = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    name: [this.auth.user()?.name ?? '', [Validators.required, Validators.minLength(2)]],
  });

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.saved.set(false);
    this.errorMessage.set(null);

    this.profileService.updateName(this.form.getRawValue().name.trim()).subscribe({
      next: () => {
        this.saving.set(false);
        this.saved.set(true);
        this.form.markAsPristine();
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(
          err.status === 0
            ? 'Cannot reach the server. Please try again in a moment.'
            : 'We could not save your changes. Please try again later.',
        );
      },
    });
  }
}
