import { type Treaty, treaty } from "@elysiajs/eden";

import type { App } from "@/app/api/[[...slugs]]/route";
import { env } from "@/env.mjs";
import { workspaceFetch } from "@/lib/workspace-session";

// The URL should point to your Next.js server (e.g., http://localhost:3000)
export const api: Treaty.Create<App>["api"] = treaty<App>(
  env.NEXT_PUBLIC_API_URL,
  { fetcher: workspaceFetch }
).api;
