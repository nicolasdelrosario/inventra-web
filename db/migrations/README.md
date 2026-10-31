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
