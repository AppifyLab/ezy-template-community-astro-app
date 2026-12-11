import type {Site} from './types';

/**
 * WHERE THE APP'S PAGES ARE, for this kind of site. Browser-safe.
 * Managed by the template: see `src/platform/README.md`.
 *
 * The same template serves two kinds of site, and the App answers different
 * pages on each host (`site.agency`, from `isDefault` in the platform's
 * `/api/public/site/v1/initial-data`):
 *
 *   COMMUNITY site  the community app: `/feeds`, `/register`, `/join`, `/login`.
 *   AGENCY site     the agency's own website, on its management host. The App
 *                   serves NO community pages there: `/feeds`, `/join`, `/plans`
 *                   and `/create-community` answer 404 and `/register` bounces
 *                   to `/login`. Visitors buy a plan instead (each plan's
 *                   `signupPath`, from `GET /site-api/plans`), and signed-in
 *                   staff work in the agency admin, `/admin`.
 *
 * Never hard-code one of these paths in a page: ask `appLinks(site)`.
 */
export interface AppLinks {
  agency: boolean;
  /** The signed-in visitor's way back into the App. */
  app: {href: string; label: string};
  /** Sign up / start: a community's registration, an agency's pricing. */
  signUp: (backPath?: string) => string;
  signUpLabel: string;
  /** Sign in, returning to `backPath` (a PATH, never a URL). */
  logIn: (backPath?: string) => string;
  /** Where an applicant (pending membership) goes: `/join` on a community. */
  applicant: {href: string; label: string};
}

/** Where an agency site's plans are shown: the home page's pricing section. */
export const PRICING_ANCHOR = '/#pricing';

const withBack = (path: string, backPath?: string) =>
  backPath ? `${path}?redirectTo=${encodeURIComponent(backPath)}` : path;

export function appLinks(site: Pick<Site, 'agency'> | null | undefined): AppLinks {
  const logIn = (backPath?: string) => withBack('/login', backPath);
  if (site?.agency) {
    const admin = {href: '/admin', label: 'Admin'};
    return {
      agency: true,
      app: admin,
      signUp: () => PRICING_ANCHOR,
      signUpLabel: 'See plans',
      logIn,
      // No join flow on an agency host: anyone signed in goes to the admin.
      applicant: admin,
    };
  }
  return {
    agency: false,
    app: {href: '/feeds', label: 'Community'},
    signUp: backPath => withBack('/register', backPath),
    signUpLabel: 'Join',
    logIn,
    applicant: {href: '/join', label: 'Finish joining'},
  };
}
