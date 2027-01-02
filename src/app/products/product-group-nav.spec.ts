import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ProductGroupNav } from './product-group-nav';

describe('ProductGroupNav', () => {
  async function currentLinksAt(address: string): Promise<(string | null)[]> {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', component: ProductGroupNav }])],
    });
    const fixture = TestBed.createComponent(ProductGroupNav);
    await TestBed.inject(Router).navigateByUrl(address);
    await fixture.whenStable();
    const nav = fixture.nativeElement as HTMLElement;
    return [...nav.querySelectorAll('[aria-current=page]')].map((link) => link.textContent);
  }

  it.each([
    ['/', ['All']],
    ['/?group=good-prices', ['Good prices']],
    ['/?group=dairy-eggs', ['Dairy and eggs']],
    ['/?search=milch', []],
    ['/products/butter', []],
  ])('marks where the reader is at %s', async (address, current) => {
    expect(await currentLinksAt(address)).toEqual(current);
  });
});
