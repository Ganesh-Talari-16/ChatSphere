# Stage 1: Build the react application
FROM node:24-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY tsconfig.json ./
COPY packages/ ./packages/
COPY apps/client/ ./apps/client/

# Install dependencies and build
RUN npm ci
RUN npm run build --workspace=@chatsphere/client

# Stage 2: Nginx runner
FROM nginx:alpine

COPY --from=builder /app/apps/client/dist /usr/share/nginx/html
COPY apps/client/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
