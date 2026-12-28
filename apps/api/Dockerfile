# Production API: SQLite and documents in /data, daily copies in /backups (both are volumes).
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages ./packages
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/mock-api/package.json apps/mock-api/
RUN npm ci --omit=dev --workspace @dxd/api --include-workspace-root
COPY apps/api apps/api
RUN mkdir -p /data /backups && chown node:node /data /backups
ENV NODE_ENV=production PORT=4000 DATA_DIR=/data BACKUP_DIR=/backups
USER node
WORKDIR /app/apps/api
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD wget -qO /dev/null http://127.0.0.1:4000/health || exit 1
CMD ["node", "--import", "tsx", "src/server.ts"]
