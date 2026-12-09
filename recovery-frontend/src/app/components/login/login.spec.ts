import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { expect, it, vi } from 'vitest';
import { Login } from './login';
import { Auth } from '../../services/auth';

it('keeps entered credentials after a failed login and allows a corrected retry', async () => {
  const login = vi.fn()
    .mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 401 })))
    .mockReturnValueOnce(of(null));
  TestBed.configureTestingModule({
    imports: [Login],
    providers: [provideRouter([]), { provide: Auth, useValue: { login } }],
  });
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  const fixture = TestBed.createComponent(Login);
  await fixture.whenStable();
  const element: HTMLElement = fixture.nativeElement;
  const loginInput = element.querySelector<HTMLInputElement>('#login')!;
  const passwordInput = element.querySelector<HTMLInputElement>('#password')!;
  const form = element.querySelector('form')!;
  loginInput.value = 'admin';
  passwordInput.value = 'wrong-password';
  loginInput.dispatchEvent(new Event('input', { bubbles: true }));
  passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await fixture.whenStable();

  expect(element.textContent).toContain('Неверный логин или пароль.');
  expect(element.textContent).not.toContain('Введи пароль');
  expect(loginInput.value).toBe('admin');
  expect(passwordInput.value).toBe('wrong-password');
  expect(navigate).not.toHaveBeenCalled();

  passwordInput.value = 'admin';
  passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await fixture.whenStable();

  expect(login).toHaveBeenLastCalledWith('admin', 'admin');
  expect(element.textContent).not.toContain('Неверный логин или пароль.');
  expect(navigate).toHaveBeenCalledWith('/services');
});
