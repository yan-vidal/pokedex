# Stage 1: Build & Dependencies
FROM node:20-alpine AS builder

RUN npm install -g pnpm
WORKDIR /app

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY api/package.json ./api/
COPY shared/package.json ./shared/

RUN pnpm install --frozen-lockfile

COPY api ./api/
COPY shared ./shared/

RUN pnpm --filter pokedex-api build

# --- Stage 2: Development & Production ---
FROM node:20-alpine

# Install Infisical CLI securely (pinned version)
ENV INFISICAL_VERSION=0.43.57
RUN apk add --no-cache curl tar bash && \
    curl -fL https://github.com/Infisical/cli/releases/download/v${INFISICAL_VERSION}/cli_${INFISICAL_VERSION}_linux_amd64.tar.gz -o infisical.tar.gz && \
    tar -xzf infisical.tar.gz -C /usr/local/bin infisical && \
    rm infisical.tar.gz && \
    chmod +x /usr/local/bin/infisical

# Install pnpm globally for dev commands
RUN npm install -g pnpm

WORKDIR /app

# Copy dependencies from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/api/node_modules ./api/node_modules

# Copy source code and config
COPY . .

EXPOSE 3000 9229

# Use Infisical to inject secrets at runtime
CMD ["infisical", "run", "--", "node", "api/dist/main"]
