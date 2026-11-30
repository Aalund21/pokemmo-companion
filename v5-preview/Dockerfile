FROM node:22-bookworm-slim
WORKDIR /app
COPY --chown=node:node index.html v5-*.js icon-192.png icon-512.png beta-server.cjs ./
USER node
ENV HOST=0.0.0.0
ENV PORT=8080
EXPOSE 8080
CMD ["node","beta-server.cjs"]
