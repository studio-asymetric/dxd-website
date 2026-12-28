FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages ./packages
COPY apps/mock-api/package.json apps/mock-api/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --workspace @dxd/mock-api --include-workspace-root
COPY apps/mock-api apps/mock-api
# Local DXD photos are served by the web container; the API only stores their paths.
ENV PORT=4000 PUBLIC_BASE_PATH=/dxd
EXPOSE 4000
CMD ["npx", "tsx", "apps/mock-api/src/server.ts"]
