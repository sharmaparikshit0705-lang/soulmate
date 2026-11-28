FROM node:20-slim

WORKDIR /app

COPY sm-full/package.json sm-full/package-lock.json ./
RUN npm ci --omit=dev

COPY sm-full/server ./server
COPY sm-full/web ./web

ENV NODE_ENV=production
ENV PORT=8080
ENV DATA_DIR=/tmp/soulmate-data

EXPOSE 8080

CMD ["node", "server/index.js"]
