import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../auth/models/auth.models';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  // Assumed backend endpoint: PUT /users/me  { name }  ->  updated user
  updateName(name: string): Observable<User> {
    return this.http.put<User>('/users/me', { name }).pipe(tap((user) => this.auth.setUser(user)));
  }
}
