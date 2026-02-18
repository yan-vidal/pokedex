# Stage 1: Build
FROM node:20-alpine AS builder

RUN npm install -g pnpm
WORKDIR /app

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY ai-service/package.json ./ai-service/
COPY shared/package.json ./shared/

RUN pnpm install --frozen-lockfile

COPY ai-service ./ai-service/
COPY shared ./shared/

RUN pnpm --filter pokedex-ai-service build

RUN pnpm --filter pokedex-ai-service --prod deploy --legacy /app/pruned

# --- Stage 2: Production ---
FROM node:20-alpine

WORKDIR /app

COPY --from=builder /app/pruned/node_modules ./node_modules
COPY --from=builder /app/ai-service/dist ./dist

EXPOSE 3001

CMD ["node", "dist/main"]
