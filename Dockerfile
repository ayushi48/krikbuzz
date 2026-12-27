FROM node:22-alpine AS web
WORKDIR /app
COPY client/package*.json client/
RUN npm ci --prefix client
COPY client client
COPY server/src/engine server/src/engine
RUN npm run build --prefix client

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY server/package*.json server/
RUN npm ci --omit=dev --prefix server
COPY server/src server/src
COPY --from=web /app/client/dist client/dist
USER node
EXPOSE 4000
CMD ["node", "server/src/index.js"]
