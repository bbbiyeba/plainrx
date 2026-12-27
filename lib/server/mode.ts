import "server-only";

/**
 * Demo unless live AI is switched on by name. A deployment with no settings, or with
 * an API key but no switch, can only serve the built-in sample papers.
 */
export const isDemo = () => process.env.PLAINRX_LIVE_AI !== "1";

/** Separate from isDemo so that live testing on made-up papers keeps the warning. */
export const showTestBanner = () => isDemo() || process.env.NEXT_PUBLIC_DEMO_MODE !== "false";
