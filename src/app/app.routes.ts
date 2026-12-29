import { Routes } from '@angular/router';
import { ProductDetailsPage } from './products/product-details-page';
import { ProductListPage } from './products/product-list-page';

export const routes: Routes = [
  { path: '', component: ProductListPage },
  { path: 'products/:slug', component: ProductDetailsPage },
  { path: '**', redirectTo: '' },
];
