import { Location } from '@angular/common';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ProductSearch } from './product-search';

@Component({ template: '' })
class EmptyPage {}

describe('ProductSearch', () => {
  let fixture: ComponentFixture<ProductSearch>;
  let field: HTMLInputElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: EmptyPage },
          { path: 'products/:slug', component: EmptyPage },
        ]),
      ],
    });
    // Without it, the router in a test doesn't hear the Back button.
    TestBed.inject(Router).setUpLocationChangeListener();
    await goTo('/products/butter');
    fixture = TestBed.createComponent(ProductSearch);
    fixture.detectChanges();
    const input = (fixture.nativeElement as HTMLElement).querySelector('input');
    if (input === null) throw new Error('The search field is missing');
    field = input;
  });

  async function goTo(url: string): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
  }

  async function type(text: string): Promise<void> {
    field.value = text;
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function address(): string {
    return TestBed.inject(Router).url;
  }

  it('puts the search into the address, from any page', async () => {
    await type('käse');

    expect(address()).toBe('/?search=k%C3%A4se');
  });

  it('leaves the search in one step back, however many letters were typed', async () => {
    await type('m');
    await type('mi');
    await type('mil');

    TestBed.inject(Location).back();

    await vi.waitFor(() => {
      expect(address()).toBe('/products/butter');
      expect(field.value).toBe('');
    });
  });

  it('stays on the page when the reader types only a space', async () => {
    await type(' ');

    expect(address()).toBe('/products/butter');
  });

  it('closes the keyboard on Enter and never reloads the page', () => {
    document.body.append(fixture.nativeElement as HTMLElement);
    field.focus();
    const submit = new Event('submit', { cancelable: true });

    field.form?.dispatchEvent(submit);

    expect(submit.defaultPrevented).toBe(true);
    expect(document.activeElement).not.toBe(field);
  });

  it('keeps a space the reader just typed', async () => {
    await type('rote ');

    expect(field.value).toBe('rote ');
  });

  it('shows all products when the field is emptied', async () => {
    await type('milch');
    await type('');

    expect(address()).toBe('/');
  });

  it('shows the search of an address someone opened', async () => {
    await goTo('/?search=milch');
    await fixture.whenStable();

    expect(field.value).toBe('milch');
  });

  it('never loses a letter typed before the address has caught up', async () => {
    field.value = 'm';
    field.dispatchEvent(new Event('input'));
    field.value = 'mi';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(field.value).toBe('mi');
    expect(address()).toBe('/?search=mi');
  });
});
