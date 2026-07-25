# Stage 1: Build packages and apps
FROM node:24-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY tsconfig.json ./
COPY packages/ ./packages/
COPY apps/server/ ./apps/server/

# Install dependencies, generate Prisma client, and compile
RUN npm ci
RUN npx prisma generate --schema=apps/server/prisma/schema.prisma
RUN npm run build --workspaces --if-present

# Stage 2: Runner stage
FROM node:24-alpine AS runner

WORKDIR /app

COPY package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/server/dist ./apps/server/dist
COPY --from=builder /app/apps/server/package.json ./apps/server/package.json
COPY --from=builder /app/apps/server/prisma ./apps/server/prisma

ENV NODE_ENV=production
ENV PORT=5000

EXPOSE 5000

CMD ["node", "apps/server/dist/index.js"]
