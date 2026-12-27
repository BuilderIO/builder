import { createRouter, defineRoutes } from '@solidjs/router';
import { render } from '@solidjs/web';

import App from './App';
import AnnouncementBar from './components/AnnouncementBar';

const root = document.getElementById('root');

const Router = createRouter({
  routes: defineRoutes([
    {
      path: '/announcements/:id',
      component: AnnouncementBar,
    },
    {
      path: '/*all',
      component: App,
    },
  ]),
});

render(() => <Router />, root!);
