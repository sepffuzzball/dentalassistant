#!/bin/sh
set -e

# Run migrations using local Prisma CLI
./node_modules/.bin/prisma migrate deploy

# Start the Next.js app
exec ./node_modules/.bin/next start
