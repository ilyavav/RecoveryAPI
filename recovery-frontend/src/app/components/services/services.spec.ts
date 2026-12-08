import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Services } from './services';
import { ServicesApi } from '../../services/services-api';
import { Auth } from '../../services/auth';
import { Service } from '../../models/service';

const records: Service[] = [
  {
    id: 1,
    name: 'Database',
    description: 'Хранилище',
    defaultPriority: 5,
    desiredReplicas: 1,
    readyReplicas: 1,
    observedAt: null,
  },
  {
    id: 2,
    name: 'API',
    description: 'Запросы',
    defaultPriority: 4,
    desiredReplicas: 2,
    readyReplicas: 0,
    observedAt: null,
  },
  {
    id: 3,
    name: 'Worker',
    description: null,
    defaultPriority: 3,
    desiredReplicas: 1,
    readyReplicas: null,
    observedAt: null,
  },
];

describe('Services page', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Services],
      providers: [
        provideRouter([]),
        { provide: ServicesApi, useValue: { getAll: vi.fn(() => of(records)) } },
        { provide: Auth, useValue: { isAdmin: signal(false) } },
      ],
    });
  });

  it('distinguishes an unknown replica count from zero and hides modification actions from a reader', async () => {
    const fixture = TestBed.createComponent(Services);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const rows = [...element.querySelectorAll('tr.mat-mdc-row')];
    const worker = rows.find((row) => row.textContent?.includes('Worker'))!;
    const api = rows.find((row) => row.textContent?.includes('API'))!;
    expect(worker.querySelector('.mat-column-replicas')?.textContent).toContain('—');
    expect(worker.textContent).toContain('Нет наблюдений');
    expect(api.querySelector('.mat-column-replicas')?.textContent).toContain('0');
    expect(element.textContent).not.toContain('Добавить сервис');
    expect(element.textContent).not.toContain('Удалить');
  });

  it('keeps unknown replica counts last in both sorting directions', async () => {
    const fixture = TestBed.createComponent(Services);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const header = element.querySelector<HTMLElement>('th.mat-column-replicas')!;
    for (let direction = 0; direction < 2; direction++) {
      header.click();
      await fixture.whenStable();
      const rows = [...element.querySelectorAll('tr.mat-mdc-row')];
      expect(rows.at(-1)?.textContent).toContain('Worker');
      expect(rows[0].textContent).toContain(direction === 0 ? 'API' : 'Database');
    }
  });

  it('preserves search results when switching from a table to cards', async () => {
    const fixture = TestBed.createComponent(Services);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector<HTMLInputElement>('input')!;
    input.value = 'запросы';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(element.querySelectorAll('tr.mat-mdc-row').length).toBe(1);
    const toggle = [
      ...element.querySelectorAll<HTMLButtonElement>('mat-button-toggle button'),
    ].find((button) => button.textContent?.includes('Карточки'))!;
    toggle.click();
    await fixture.whenStable();
    expect(element.querySelectorAll('mat-card').length).toBe(1);
    expect(element.querySelector('mat-card-title')?.textContent).toBe('API');
    expect(element.querySelector('.result-count')?.textContent).toContain('1 из 3');
  });
});
