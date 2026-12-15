FROM node:24-alpine
WORKDIR /app
COPY admin.mjs server.mjs boards.js *.html sw.js manifest.webmanifest 192.png 512.png ./
RUN mkdir -p /data && chown node:node /data
ENV HOST=0.0.0.0 PORT=3000 DB_PATH=/data/wordtide.db COOKIE_SECURE=1
USER node
EXPOSE 3000
CMD ["node","server.mjs"]
