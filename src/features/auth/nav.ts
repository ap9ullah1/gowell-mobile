import { createNavigationContainerRef } from '@react-navigation/native';
import type { AuthRoutes } from './types';

/** The signed-out stack. Auth actions move between steps; screens do not import each other. */
export const authNavRef = createNavigationContainerRef<AuthRoutes>();

export function openAuthStep(name: keyof AuthRoutes) {
  if (authNavRef.isReady()) authNavRef.navigate(name);
}
