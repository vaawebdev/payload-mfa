#!/usr/bin/env bash
set -euo pipefail

rm -rf suite
mkdir -p suite/tests
cp -R ../../../src ../../../vitest.config.ts ../../../tsconfig.json suite
cp -R ../../e2e ../../helpers suite/tests

export EXPECTED_PAYLOAD
EXPECTED_PAYLOAD=$(node -p "require('./package.json').dependencies.payload")
vitest run --root suite
