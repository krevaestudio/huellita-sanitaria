/** Internal route that holds the landing page. It is only reached through a rewrite from `/`. */
export const LANDING_PATH = "/inicio";

/** Only the exact value `true` turns the landing on; anything else keeps the normal start. */
export function isLandingEnabled(value: string | undefined): boolean {
  return value === "true";
}

/** A visitor without a session at exactly `/` sees the landing when the installation enabled it. */
export function shouldShowLanding(input: {
  flag: string | undefined;
  isAuthenticated: boolean;
  pathname: string;
}): boolean {
  return isLandingEnabled(input.flag) && !input.isAuthenticated && input.pathname === "/";
}
