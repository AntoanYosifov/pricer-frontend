import { Component, computed, inject, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

/** The search field in the header. The address holds the search, so results can be shared and Back works. */
@Component({
  selector: 'app-product-search',
  styleUrl: './product-search.css',
  template: `
    <form role="search" (submit)="$event.preventDefault(); field.blur()">
      <label class="hidden-label" for="product-search">Search products</label>
      <input
        #field
        id="product-search"
        type="search"
        placeholder="Search, e.g. Milch"
        autocomplete="off"
        enterkeyhint="search"
        [value]="text()"
        (input)="search(field.value)"
      />
    </form>
  `,
})
export class ProductSearch {
  private readonly router = inject(Router);
  private readonly address = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  private readonly searchInAddress = computed(() => {
    const search: unknown = this.router.parseUrl(this.address()).queryParams['search'];
    return typeof search === 'string' ? search : '';
  });
  /** Follows the address, but what the reader types counts at once: the address arrives a moment later. */
  protected readonly text = linkedSignal(() => this.searchInAddress());

  protected search(text: string): void {
    const wasSearching = this.searchInAddress() !== '';
    this.text.set(text);
    // A space alone is no search, and no reason to leave the page.
    if (text.trim() === '' && !wasSearching) return;
    void this.router.navigate(['/'], {
      queryParams: text.trim() === '' ? {} : { search: text },
      // One step back leaves the search, not one letter of it.
      replaceUrl: wasSearching,
    });
  }
}
