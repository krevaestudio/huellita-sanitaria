import { unstable_rethrow } from "next/navigation";

/**
 * True for the errors Next throws to navigate (`redirect`, `notFound`). A server action that
 * redirects also rejects the awaiting client code with one; Next already navigates for it, so
 * client catch blocks should ignore it instead of reporting a failure.
 */
export function isNavigationError(error: unknown): boolean {
  try {
    unstable_rethrow(error);
    return false;
  } catch {
    return true;
  }
}
