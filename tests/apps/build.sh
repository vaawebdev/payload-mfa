#!/usr/bin/env bash
set -euo pipefail

plugin=node_modules/@vaawebdev/payload-mfa
rm -rf .next "$plugin" cms.db* mails.log
mkdir -p "$plugin"
cp -R ../../../package.json ../../../dist "$plugin"
cp -R ../source/. .

payload generate:importmap
NODE_ENV=development payload run src/create-admin.ts
next build
