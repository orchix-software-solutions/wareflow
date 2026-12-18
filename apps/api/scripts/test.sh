#!/usr/bin/env bash
# Clones the dev DB named in .env's DATABASE_URL into wareflow_test (as the local superuser),
# then runs the tests as the non-superuser app role so row-level security is really enforced.
set -euo pipefail
cd "$(dirname "$0")/.."
SRC_DB="$(grep ^DATABASE_URL= .env | cut -d= -f2- | sed 's#.*/##; s#?.*##')"
dropdb --if-exists -h localhost wareflow_test
createdb -h localhost wareflow_test
pg_dump -h localhost "$SRC_DB" | psql -q -h localhost wareflow_test >/dev/null
WEBHOOK_ALLOW_PRIVATE=true DATABASE_URL="postgresql://wareflow_app:wareflow_app_dev@localhost:5432/wareflow_test" bun test "$@"
