/**
 * Every port an e2e spec uses goes through here, so two suites can run at once with different E2E_PORT values
 * (see README). Bases stay at their 31xx-38xx values by default; E2E_PORT shifts them all by the same offset.
 */
export const port = (base: number): number => base + (Number(process.env.E2E_PORT ?? 3100) - 3100);
