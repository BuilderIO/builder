import type { Routes } from '@angular/router';
import { CatchAllComponent } from './catch-all.component';
import { builderPropsResolver } from './builder-props.resolver';

export const routes: Routes = [
  {
    path: '**',
    component: CatchAllComponent,
    resolve: { builderProps: builderPropsResolver },
  },
];
