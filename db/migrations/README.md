# Manual SQL migrations

Run `20261030_session_version.sql` against the production schema before deploying
the code that requires `users.session_version`. It is additive and initializes
existing users to version `0`. The statement uses a short lock timeout and fails
closed if the column already exists with an incompatible type/default/nullability.

Do not use `pnpm db:migrate` for this deployment: this repository has no Drizzle
migration baseline/history, and that command generates migration files rather
than applying this SQL. Keep the column during rollback: never restore application
validators that accept legacy or revoked JWTs. If the security check cannot be
preserved, stop the rollout and fix forward instead of reverting the validators.
Legacy JWTs without the new claim require explicit reauthentication.

## Password recovery rate limits

`20261102_password_recovery_rate_events.sql` must be reviewed and applied once
to the shared PostgreSQL database before deploying the recovery limiter. It is
additive and contains only HMAC keys and event timestamps. It was verified in
disposable local databases; this does not imply a production rollout. Application
rollback must leave the table and
indexes in place while any instance can still use the limiter; drop them only
after all such code is removed and a separate rollback is approved.

Before enabling the recovery endpoints, configure `TRUSTED_PROXY_IP_HEADER`
to the single-valued header set by the ingress. The ingress must strip a
client-supplied value and overwrite it with one canonical IP literal, and the
network must block direct access to the application origin. The app cannot
verify the real proxy or peer address under the current Next/Elysia adapter;
this remains a deployment prerequisite and has not been verified here. Do not
fall back to `X-Forwarded-For` unless the ingress explicitly normalizes and
sets that exact configured header. Set `APP_URL` to the canonical public app
origin; do not derive recovery links from request Host. Configure SMTP secrets
only in the deployment environment.

Recovery email delivery is best-effort through Next.js `after()`. A local HTTP
test does not prove that a production host keeps post-response work alive; the
chosen host must support Next's request context and `waitUntil` lifecycle for
this callback. Verify this on the actual hosting platform before enabling the
recovery endpoint, and do not claim successful delivery in the public response.

## Audit events

`20261102_audit_events.sql` is an additive schema change for the audit event
store. Review and apply it once to the target PostgreSQL database before
deploying application code that writes or reads `public.audit_events`. The
migration was tested on disposable local databases; production rollout requires
separate coordination.

The runtime application role must not own the table. Grant it only `SELECT` and
`INSERT` on `public.audit_events`; revoke `UPDATE`, `DELETE`, and `TRUNCATE`.
Keep schema ownership and migration privileges with a separate deployment
role. Do not add a scheduled or manual age-based purge: no retention policy is
approved.

Coordinate rollout so the table and grants are ready before any application
instance uses audit operations. During application rollback, keep the table and
events in place and retain the restricted grants; do not drop the table or
revoke `SELECT`/`INSERT` while any running or rollback-capable version can use
it. Removing the storage requires a separate approved data-retention and
rollback plan.

## Stock reservation audit

`20261204_audit_stock_reservations.sql` expands the audit entity constraint and
preserves all existing events. Run it in a deployment window before starting
the application version that writes reservation events. Retire previous readers
before the first new event is written. Rollback requires a reader that supports
the `stock` entity. Keep the expanded constraint, existing events and grants.

## Kardex valuation

`20261203_kardex_bigint_costs.sql` widens both kardex amount columns to `bigint`
and preserves their existing values. Stop application traffic during the change,
apply the SQL, then start the version that supports the widened columns. PostgreSQL
may rewrite the table under an exclusive lock. The migration waits up to five
seconds for the lock. Keep the widened columns and use a compatible application
version during rollback.

## Purchase order creation requests

Apply `20261205_purchase_order_requests.sql` once before deploying the draft
creation retry flow. The migration adds a table linked to existing orders and
keeps all existing orders and their numbers. Leave this table in place if the
application is rolled back.

## Stock adjustment confirmations

Apply `20261205_stock_adjustment_requests.sql` once before deploying adjustment
confirmation retries. The migration adds a table and preserves all existing
stock balances, movements, and audit events. Keep the table during application
rollback.

## Fresh local development databases

For an explicitly authorized empty local database, the Drizzle schema at commit
`4ed7a54` can serve as the baseline before applying the recovery, product custom
fields, private attachments and audit SQL files dated `20261102` once. That
baseline already includes `users.session_version`; its idempotent migration may
also be applied. The SQL files are applied manually and do not establish a
Drizzle migration history. Do not reapply them over the current schema or reset
or migrate another environment without separate approval.
