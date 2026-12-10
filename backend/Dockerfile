# Desde la raíz del repositorio: docker build -f backend/Dockerfile .
FROM node:22-alpine AS build
WORKDIR /school/backend
COPY backend/package*.json ./
RUN npm ci
COPY backend/tsconfig.json ./
COPY backend/src ./src
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
WORKDIR /school/backend
COPY --from=build /school/backend/dist ./dist
COPY --from=build /school/backend/node_modules ./node_modules
COPY api ../api
COPY server/school.cjs ../server/school.cjs
USER node
EXPOSE 4000
CMD ["node","dist/index.js"]
