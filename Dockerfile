FROM node:24-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
COPY front-end/package.json ./front-end/package.json
RUN npm ci

COPY front-end/ ./front-end/
RUN npm run build

FROM node:24-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY package.json package-lock.json ./
COPY front-end/package.json ./front-end/package.json
RUN npm ci --omit=dev --ignore-scripts

COPY api/ ./api/
COPY data/ ./data/
COPY lib/ ./lib/
COPY scripts/ ./scripts/
COPY --from=builder /app/front-end/dist/front-end/browser/ ./front-end/dist/front-end/browser/

EXPOSE 3000

CMD ["node", "scripts/local-server.mjs"]
