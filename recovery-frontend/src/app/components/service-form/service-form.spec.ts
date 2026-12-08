import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ServiceForm } from './service-form';
import { ServicesApi } from '../../services/services-api';

describe('Service form', () => {
  const create = vi.fn(() => of({ id: 42 }));

  beforeEach(() => {
    create.mockClear();
    TestBed.configureTestingModule({
      imports: [ServiceForm],
      providers: [provideRouter([]), { provide: ServicesApi, useValue: { create } }],
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  function fill(fixture: ComponentFixture<ServiceForm>, name: string, value: string): void {
    const input = fixture.nativeElement.querySelector(
      '[formcontrolname="' + name + '"]',
    ) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function submit(fixture: ComponentFixture<ServiceForm>): void {
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }

  it('rejects whitespace names and fractional priorities before sending a request', async () => {
    const fixture = TestBed.createComponent(ServiceForm);
    await fixture.whenStable();
    fill(fixture, 'name', '   ');
    submit(fixture);
    await fixture.whenStable();
    expect(create).not.toHaveBeenCalled();
    fill(fixture, 'name', 'Valid name');
    fill(fixture, 'defaultPriority', '1.5');
    submit(fixture);
    await fixture.whenStable();
    expect(create).not.toHaveBeenCalled();
  });

  it('submits a trimmed name and preserves a valid zero replica target', async () => {
    const fixture = TestBed.createComponent(ServiceForm);
    await fixture.whenStable();
    fill(fixture, 'name', '  New service  ');
    fill(fixture, 'desiredReplicas', '0');
    submit(fixture);
    await fixture.whenStable();
    expect(create).toHaveBeenCalledWith({
      name: 'New service',
      description: null,
      defaultPriority: 3,
      desiredReplicas: 0,
    });
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/services', 42]);
  });
});
