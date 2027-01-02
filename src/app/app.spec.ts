import { Location, ViewportScroller } from '@angular/common';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { bootstrapApplication } from '@angular/platform-browser';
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

    TestBed.inject(HttpTestingController).expectOne(`/api/products?page=${String(page)}&size=100`);
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toBe('Is now a good time to buy?');
    expect(element.querySelector('header input[type=search]')).not.toBeNull();
    expect(element.querySelector('header a')?.getAttribute('aria-label')).toContain('Pricer');
    expect(element.querySelector('header nav a[href="/?group=drinks"]')).not.toBeNull();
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

  /** Started for real: the test setup above never starts the router's scrolling. */
  it('restores the scroll position on Back', async () => {
    document.body.append(document.createElement('app-root'));
    const app = await bootstrapApplication(App, {
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
    const scroller = app.injector.get(ViewportScroller);
    vi.spyOn(scroller, 'getScrollPosition').mockReturnValue([0, 900]);
    const scrolled = vi.spyOn(scroller, 'scrollToPosition').mockReturnValue();

    await app.injector.get(Router).navigateByUrl('/products/butter');
    app.injector.get(Location).back();

    await vi.waitFor(() => {
      expect(scrolled.mock.lastCall?.[0]).toEqual([0, 900]);
    });
    app.destroy();
  });
});
