export type NavGroupId = 'general' | 'analytics' | 'management';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  matchPrefixes: string[];
  iconName:
    | 'LayoutDashboard'
    | 'CalendarDays'
    | 'Users'
    | 'Shield'
    | 'BarChart3'
    | 'Swords'
    | 'Sparkles'
    | 'Cpu'
    | 'Ticket'
    | 'History'
    | 'TrendingUp'
    | 'Settings';
  badge?: string;
}

export interface NavGroup {
  id: NavGroupId;
  label: string;
  items: NavItem[];
}

export const NBA_NAVIGATION_MAP: NavGroup[] = [
  {
    id: 'general',
    label: 'General',
    items: [
      { id: 'dashboard', label: 'Dashboard', path: '/', matchPrefixes: ['/'], iconName: 'LayoutDashboard' },
      { id: 'games', label: 'Partidos', path: '/games', matchPrefixes: ['/games'], iconName: 'CalendarDays', badge: 'Pronto' },
      { id: 'players', label: 'Jugadores', path: '/players', matchPrefixes: ['/players'], iconName: 'Users' },
      { id: 'teams', label: 'Equipos', path: '/teams', matchPrefixes: ['/teams'], iconName: 'Shield', badge: 'Pronto' },
    ],
  },
  {
    id: 'analytics',
    label: 'Análisis',
    items: [
      { id: 'stats', label: 'Estadísticas', path: '/analytics/stats', matchPrefixes: ['/analytics/stats'], iconName: 'BarChart3', badge: 'Pronto' },
      { id: 'matchups', label: 'Matchups', path: '/analytics/matchups', matchPrefixes: ['/analytics/matchups'], iconName: 'Swords', badge: 'Pronto' },
      { id: 'predictions', label: 'Predicciones', path: '/analytics/predictions', matchPrefixes: ['/analytics/predictions'], iconName: 'Sparkles', badge: 'Pronto' },
      { id: 'center', label: 'Centro de análisis', path: '/analytics/center', matchPrefixes: ['/analytics/center'], iconName: 'Cpu', badge: 'Pronto' },
    ],
  },
  {
    id: 'management',
    label: 'Gestión',
    items: [
      { id: 'ticket-builder', label: 'Constructor de tickets', path: '/tickets/builder', matchPrefixes: ['/tickets'], iconName: 'Ticket', badge: 'Pronto' },
      { id: 'history', label: 'Historial', path: '/history', matchPrefixes: ['/history'], iconName: 'History', badge: 'Pronto' },
      { id: 'performance', label: 'Rendimiento', path: '/performance', matchPrefixes: ['/performance'], iconName: 'TrendingUp', badge: 'Pronto' },
      { id: 'settings', label: 'Configuración', path: '/settings', matchPrefixes: ['/settings'], iconName: 'Settings', badge: 'Pronto' },
    ],
  },
];
