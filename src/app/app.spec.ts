import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TestBed } from '@angular/core/testing';
import { routes } from './app.routes';

describe('routes', () => {
  it.each(['/', '/no-such-page'])('shows the product list at %s', async (url) => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClientTesting()],
    });

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);

    TestBed.inject(HttpTestingController).expectOne('/api/products');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Pricer');
  });
});
