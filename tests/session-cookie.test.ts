import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";

test("session cookies use Secure in production, over HTTPS or when explicitly enabled", () => {
  const cases = [
    { env: "development", flag: "", expected: [false, true] },
    { env: "development", flag: "false", expected: [false, true] },
    { env: "test", flag: "true", expected: [true, true] },
    { env: "production", flag: "false", expected: [true, true] },
  ] as const;

  for (const { env, flag, expected } of cases) {
    const output = execFileSync(
      process.execPath,
      [
        "--import",
        "tsx",
        "--input-type=module",
        "-e",
        `import { sessionCookieOptions } from "./src/server/auth/session-cookie.ts";
       const flags = ["http:", "https:"].map((scheme) =>
         sessionCookieOptions(new Request(scheme + "//localhost"), 7200).secure);
       console.log(JSON.stringify(flags));`,
      ],
      {
        encoding: "utf8",
        env: {
          NODE_ENV: env,
          COOKIE_SECURE: flag,
          JWT_SECRET: "cookie-fixture-only",
          DATABASE_URL: "postgresql://localhost/cookie_fixture_unused",
          NEXT_PUBLIC_API_URL: "http://localhost:3000",
        },
      }
    );

    assert.deepEqual(
      JSON.parse(output),
      expected,
      `${env} COOKIE_SECURE=${flag}`
    );
  }
});
