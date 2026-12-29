FROM node:20-alpine AS builder

WORKDIR /app

COPY frontend/package*.json ./
RUN npm ci --legacy-peer-deps || npm install --legacy-peer-deps
COPY frontend/ .

# Build-time env vars: changing PORTFOLIO_STYLE (1..12 or slug) & redeploying compiles ONLY that chosen edition
ARG NEXT_PUBLIC_API_URL
ARG BACKEND_INTERNAL_URL=http://backend:80/api
ARG PORTFOLIO_STYLE=12
ARG NEXT_PUBLIC_PORTFOLIO_STYLE=12

ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV BACKEND_INTERNAL_URL=$BACKEND_INTERNAL_URL
ENV PORTFOLIO_STYLE=$PORTFOLIO_STYLE
ENV NEXT_PUBLIC_PORTFOLIO_STYLE=$NEXT_PUBLIC_PORTFOLIO_STYLE
ENV DOCKER_STANDALONE=true
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_OPTIONS=--dns-result-order=ipv4first

# Compile chosen edition with webpack tree-shaking into a minimal standalone bundle
RUN npx next build --webpack

FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

ARG PORTFOLIO_STYLE=12
ARG NEXT_PUBLIC_PORTFOLIO_STYLE=12
ARG BACKEND_INTERNAL_URL=http://backend:80/api
ENV PORTFOLIO_STYLE=$PORTFOLIO_STYLE
ENV NEXT_PUBLIC_PORTFOLIO_STYLE=$NEXT_PUBLIC_PORTFOLIO_STYLE
ENV BACKEND_INTERNAL_URL=$BACKEND_INTERNAL_URL

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
