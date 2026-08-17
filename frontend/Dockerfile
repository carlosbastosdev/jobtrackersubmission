# syntax=docker/dockerfile:1

# ---- deps: install once, cached across builds unless package*.json changes
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---- builder: type-check + production build
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---- runner: slim, non-root, only the standalone output
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
# `shared/lib/http/backend-client.ts` reads this server-side only — the
# browser never talks to the API directly (Server Components/Actions
# proxy every call), so no NEXT_PUBLIC_* build-time var is needed.
# docker-compose overrides this to point at the `api` service by name.
ENV BACKEND_URL=http://localhost:5080

CMD ["node", "server.js"]
