# Stage 1: Build & Dependencies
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

# --- Stage 2: Development & Production ---
FROM node:20-alpine

RUN npm install -g pnpm

WORKDIR /app

# Copy dependencies from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/ai-service/node_modules ./ai-service/node_modules

# Copy source code
COPY . .

EXPOSE 3001 9230

# Default command for production (can be overridden by docker-compose)
CMD ["node", "ai-service/dist/main"]
