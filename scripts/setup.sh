#!/bin/sh
set -eu
npm ci
npm run demo
if [ "${1:-}" = "--supabase" ]; then
  command -v supabase >/dev/null || { echo 'Install the Supabase CLI and start Docker first.'; exit 1; }
  supabase start
  echo 'Set .env.local using supabase status, then run npm run dev.'
else
  echo 'Open Demo.html directly, or run npm run dev for the shared SQLite demo.'
fi
