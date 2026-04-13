import { useState, useEffect, useCallback } from 'react';

export type Route =
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'reset-password'
  | 'dashboard'
  | 'profile'
  | 'planner'
  | 'presets'
  | 'record'
  | 'log'
  | 'log-detail';

interface RouterState {
  route: Route;
  params: Record<string, string>;
}

function parseHash(): RouterState {
  const hash = window.location.hash.slice(1) || '/';
  const [path, queryString] = hash.split('?');
  const params: Record<string, string> = {};

  if (queryString) {
    for (const pair of queryString.split('&')) {
      const [key, value] = pair.split('=');
      if (key) params[decodeURIComponent(key)] = decodeURIComponent(value || '');
    }
  }

  const routeMap: Record<string, Route> = {
    '/': 'dashboard',
    '/login': 'login',
    '/register': 'register',
    '/forgot-password': 'forgot-password',
    '/reset-password': 'reset-password',
    '/profile': 'profile',
    '/planner': 'planner',
    '/presets': 'presets',
    '/record': 'record',
    '/log': 'log',
    '/log-detail': 'log-detail',
  };

  return {
    route: routeMap[path] || 'dashboard',
    params,
  };
}

export function useRouter() {
  const [state, setState] = useState<RouterState>(parseHash);

  useEffect(() => {
    const handler = () => setState(parseHash());
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);

  const navigate = useCallback((route: Route, params?: Record<string, string>) => {
    const routePaths: Record<Route, string> = {
      login: '/login',
      register: '/register',
      'forgot-password': '/forgot-password',
      'reset-password': '/reset-password',
      dashboard: '/',
      profile: '/profile',
      planner: '/planner',
      presets: '/presets',
      record: '/record',
      log: '/log',
      'log-detail': '/log-detail',
    };

    let hash = routePaths[route];
    if (params && Object.keys(params).length > 0) {
      const query = Object.entries(params)
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
        .join('&');
      hash += `?${query}`;
    }
    window.location.hash = hash;
  }, []);

  return { ...state, navigate };
}
