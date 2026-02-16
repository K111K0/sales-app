export type PwaAppTarget = 'sales' | 'admin';

const MANIFEST_BY_TARGET: Record<PwaAppTarget, string> = {
  sales: '/manifest-sales.json',
  admin: '/manifest-admin.json'
};

const THEME_COLOR_BY_TARGET: Record<PwaAppTarget, string> = {
  sales: '#1d4ed8',
  admin: '#0f172a'
};

const APP_TITLE_BY_TARGET: Record<PwaAppTarget, string> = {
  sales: 'DhyafaTech ',
  admin: 'Dhyafatech Management'
};

export const getPwaTargetFromPath = (pathname: string): PwaAppTarget => {
  if (pathname.startsWith('/admin')) return 'admin';
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) return 'admin';
  return 'sales';
};

export const getPwaTargetFromSearch = (search: string): PwaAppTarget | null => {
  const params = new URLSearchParams(search);
  const value = params.get('pwa');
  if (value === 'sales' || value === 'admin') {
    return value;
  }
  return null;
};

export const getInstalledAppMode = (search: string): PwaAppTarget | null => {
  const params = new URLSearchParams(search);
  const value = params.get('app');
  if (value === 'sales' || value === 'admin') {
    return value;
  }
  return null;
};

const DEFAULT_HASH_BY_TARGET: Record<PwaAppTarget, string> = {
  sales: '/dashboard',
  admin: '/admin'
};

const INSTALL_PATH_BY_TARGET: Record<PwaAppTarget, string> = {
  sales: '/sales/',
  admin: '/admin/'
};

const normalizeHashPath = (value: string | undefined, target: PwaAppTarget): string => {
  const fallback = DEFAULT_HASH_BY_TARGET[target];
  if (!value || value === '/') return fallback;
  if (!value.startsWith('/')) return `/${value}`;
  return value;
};

export const getPwaLaunchUrl = (target: PwaAppTarget, hashPath?: string): string => {
  const basePath = INSTALL_PATH_BY_TARGET[target];
  const hash = normalizeHashPath(hashPath, target);
  return `${basePath}?app=${target}&pwa=${target}#${hash}`;
};

export const applyPwaManifest = (target: PwaAppTarget): void => {
  if (typeof document === 'undefined') return;

  let manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (!manifestLink) {
    manifestLink = document.createElement('link');
    manifestLink.rel = 'manifest';
    document.head.appendChild(manifestLink);
  }

  const nextManifest = MANIFEST_BY_TARGET[target];
  if (manifestLink.getAttribute('href') !== nextManifest) {
    manifestLink.setAttribute('href', nextManifest);
  }

  document.documentElement.setAttribute('data-pwa-target', target);

  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', THEME_COLOR_BY_TARGET[target]);
  }

  const appleTitleMeta = document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-title"]');
  if (appleTitleMeta) {
    appleTitleMeta.setAttribute('content', APP_TITLE_BY_TARGET[target]);
  }
};
