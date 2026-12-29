#!/usr/bin/env bash
set -euo pipefail

postgres=postgres@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325
mongodb=mongo@sha256:409c6c0c62512e19f2b24460e17d5114ed147d555ef4b782d72c902cb816c81c

wait_for() {
  for _ in {1..60}; do
    if docker exec "$@" > /dev/null 2>&1; then return; fi
    sleep 1
  done
  echo "The database did not start" >&2
  exit 1
}

case "$1" in
  sqlite) ;;
  postgres)
    docker run -d --rm --name mfa-postgres -p 54329:5432 -e POSTGRES_PASSWORD=postgres "$postgres" >&2
    wait_for mfa-postgres pg_isready -h 127.0.0.1 -U postgres
    echo "TEST_DATABASE_URL=postgres://postgres:postgres@localhost:54329/postgres"
    ;;
  mongodb)
    docker run -d --rm --name mfa-mongodb -p 27018:27017 "$mongodb" --replSet rs0 --bind_ip_all >&2
    wait_for mfa-mongodb mongosh --quiet --eval 'rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "localhost:27017" }] })'
    wait_for mfa-mongodb mongosh --quiet --eval 'if (!db.hello().isWritablePrimary) quit(1)'
    echo "TEST_DATABASE_URL=mongodb://localhost:27018/?replicaSet=rs0&directConnection=true"
    ;;
esac
