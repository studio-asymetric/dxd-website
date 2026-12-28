# Build the Vite site, serve it with nginx under /dxd and proxy /dxd/api to the mock API.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages ./packages
COPY apps/web/package.json apps/web/
COPY apps/mock-api/package.json apps/mock-api/
COPY apps/api/package.json apps/api/
RUN npm ci --workspace @dxd/web --include-workspace-root
COPY apps/web apps/web
ARG VITE_BASE_PATH=/dxd/
ARG VITE_API_MODE=mock
# Meta pixel ID. Empty: no pixel at all. With it, the pixel still loads only after the visitor agrees.
ARG VITE_META_PIXEL_ID=
ENV VITE_BASE_PATH=$VITE_BASE_PATH VITE_API_MODE=$VITE_API_MODE VITE_META_PIXEL_ID=$VITE_META_PIXEL_ID
RUN npm run build -w @dxd/web

FROM nginx:1.27-alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html/dxd
EXPOSE 80
