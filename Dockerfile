FROM node:24-bookworm-slim

ENV NODE_ENV=production

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --chown=node:node src ./src
RUN mkdir -p /app/src/audios /app/src/audiosAnswers \
    && chown -R node:node /app/src/audios /app/src/audiosAnswers

USER node

EXPOSE 5000

CMD ["node", "src/index.js"]
