import { Routes } from '@angular/router';
import { ProductListPage } from './products/product-list-page';

export const routes: Routes = [
  { path: '', component: ProductListPage },
  { path: '**', redirectTo: '' },
];
