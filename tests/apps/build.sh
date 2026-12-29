#!/usr/bin/env bash
set -euo pipefail

plugin=node_modules/@vaawebdev/payload-mfa
rm -rf .next "$plugin" mails.log
mkdir -p "$plugin"
cp -R ../../../package.json ../../../dist "$plugin"
cp -R ../source/. .

payload generate:importmap
NODE_ENV=development PAYLOAD_DROP_DATABASE=true payload run src/create-admin.ts
next build
