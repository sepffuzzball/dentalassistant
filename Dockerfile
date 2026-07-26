FROM node:20-alpine AS builder

ARG DATABASE_URL=postgresql://fake-user:fake-pass@localhost:5432/fake-db?schema=public
ENV DATABASE_URL=$DATABASE_URL

WORKDIR /app

# Install all dependencies (including dev)
COPY package*.json ./
RUN npm ci

# Copy source
COPY . .

# Generate Prisma client locally
RUN ./node_modules/.bin/prisma generate

# Build Next.js
RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /app

# Create non-root user
RUN addgroup --system --gid 1001 appuser && \
    adduser --system --uid 1001 appuser

# Copy built artifacts and node_modules
COPY --from=builder /app .

USER appuser

ENV NODE_ENV=production

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=30s --start-period=5s --retries=3 \
    CMD ["node", "--eval", "fetch('http://localhost:3000/api/health').then(r => { process.exit(r.ok ? 0 : 1) }).catch(() => process.exit(1))"]

# Use docker-entrypoint.sh as the entrypoint (runs migrations then starts app)
ENTRYPOINT ["/app/docker-entrypoint.sh"]
