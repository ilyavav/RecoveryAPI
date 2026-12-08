import { HttpErrorResponse } from '@angular/common/http';
import { ValidatorFn } from '@angular/forms';

export const trimmedRequired: ValidatorFn = (control) =>
  typeof control.value === 'string' && control.value.trim() ? null : { required: true };

export const integer: ValidatorFn = (control) =>
  control.value === null || control.value === '' || Number.isInteger(control.value)
    ? null
    : { integer: true };

export const pastDate: ValidatorFn = (control) => {
  if (!control.value) return null;
  const time = new Date(control.value).getTime();
  return Number.isFinite(time) && time <= Date.now() ? null : { date: true };
};

export function localDateTime(date = new Date()): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function apiError(error: HttpErrorResponse): string {
  if (error.status === 0) return 'Не удалось связаться с сервером.';
  if (error.status === 401) return 'Войди в систему снова.';
  if (error.status === 403) return 'Недостаточно прав для этого действия.';
  if (error.status === 404) return 'Запись не найдена.';
  if (typeof error.error?.message === 'string') return error.error.message;
  if (error.status === 409) return 'Действие конфликтует с текущим состоянием данных.';
  return 'Не удалось выполнить действие. Проверь данные и попробуй снова.';
}
