FROM node:24-alpine
WORKDIR /app
COPY backup.mjs server.mjs boards.js index.html sw.js manifest.webmanifest 192.png 512.png ./
RUN mkdir -p /data && chown node:node /data
ENV WORDTIDE_BACKUP_START=1 HOST=0.0.0.0 PORT=3000 DB_PATH=/data/wordtide.db COOKIE_SECURE=1
USER node
EXPOSE 3000
CMD ["node","backup.mjs"]

