import { Routes } from '@angular/router';
import { RecipeListComponent } from './features/recipe-list/recipe-list';
import { RecipeDetailComponent } from './features/recipe-detail/recipe-detail';
import { NotFoundComponent } from './features/not-found/not-found';
import { TagsComponent } from './features/tags/tags';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'recipes',
    pathMatch: 'full'
  },
  {
    path: 'recipes',
    component: RecipeListComponent
    //loadComponent: () => import('./features/recipe-list/recipe-list').then(m => m.RecipeListComponent)
  },
  {
    path: 'tags',
    component: TagsComponent
  },
  {
    path: 'recipes/:id',
    component: RecipeDetailComponent
    //loadComponent: () => import('./features/recipe-detail/recipe-detail').then(m => m.RecipeDetailComponent)
  },
  {
    path: '**',
    component: NotFoundComponent
  }
];