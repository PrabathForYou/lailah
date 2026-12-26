FROM oven/bun:latest AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install
COPY . .
ARG VITE_BASE_PATH=/lailah/
ARG VITE_API_URL
ARG VITE_BACKEND_API_URL
ENV VITE_BASE_PATH=$VITE_BASE_PATH VITE_API_URL=$VITE_API_URL VITE_BACKEND_API_URL=$VITE_BACKEND_API_URL
RUN bun run build
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html/lailah
EXPOSE 80
