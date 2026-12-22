import type { Routes } from '@angular/router';
import { CatchAllComponent, builderPropsResolver } from './catch-all.component';

export const routes: Routes = [
  {
    path: '**',
    component: CatchAllComponent,
    resolve: { builderProps: builderPropsResolver },
  },
];
