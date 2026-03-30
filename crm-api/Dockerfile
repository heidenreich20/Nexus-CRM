FROM node:20-alpine AS base
RUN apk add --no-cache wget
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM base AS development
COPY tsconfig.json ./
COPY src ./src
EXPOSE 4000
CMD ["node", "--loader", "ts-node/esm", "src/index.ts"]

FROM base AS builder
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:20-alpine AS production
RUN apk add --no-cache wget dumb-init
RUN addgroup -S crm && adduser -S crm -G crm
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=base /app/node_modules ./node_modules
COPY package*.json ./
USER crm
HEALTHCHECK --interval=15s --timeout=5s --retries=3 \
  CMD wget -qO- http://localhost:4000/health || exit 1
EXPOSE 4000
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/index.js"]
