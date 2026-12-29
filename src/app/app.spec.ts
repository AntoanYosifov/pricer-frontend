import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from './app';
import { appConfig } from './app.config';

describe('App', () => {
  it.each([
    ['/', 0],
    ['/?page=2', 1],
    ['/?page=nonsense', 0],
    ['/no-such-page', 0],
  ])('at %s loads page %i of the product list', async (url, page) => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(App);

    await TestBed.inject(Router).navigateByUrl(url);
    fixture.detectChanges();

    TestBed.inject(HttpTestingController).expectOne(`/api/products?page=${String(page)}`);
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toBe('Pricer');
  });

  it('at /products/butter loads that product', async () => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(App);

    await TestBed.inject(Router).navigateByUrl('/products/butter');
    fixture.detectChanges();

    TestBed.inject(HttpTestingController).expectOne('/api/products/butter');
  });
});
