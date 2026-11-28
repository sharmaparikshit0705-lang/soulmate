FROM node:20-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server ./server
COPY web ./web

ENV NODE_ENV=production
ENV PORT=8080
ENV DATA_DIR=/tmp/soulmate-data

EXPOSE 8080

CMD ["node", "server/index.js"]
