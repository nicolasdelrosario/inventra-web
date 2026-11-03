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

## Audit events
`20261102_audit_events.sql` is an additive schema change for the audit event
store. Review and apply it once to the target PostgreSQL database before
deploying application code that writes or reads `public.audit_events`. The
migration was tested on disposable local databases and applied to the recreated
local development database; it has not been applied to a production database.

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
