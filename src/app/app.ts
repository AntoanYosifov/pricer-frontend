import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { ProductGroupNav } from './products/product-group-nav';
import { ProductSearch } from './products/product-search';

@Component({
  imports: [ProductGroupNav, ProductSearch, RouterLink, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
