import { router, type Href } from 'expo-router';

/** A page opened straight from a link has nothing behind it, so it needs somewhere to go. */
export function goBack(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
