FROM node:22-bookworm-slim
WORKDIR /app
COPY --chown=node:node index.html v5-*.js icon-192.png icon-512.png beta-server.cjs ./
# Only explicitly reviewed standalone tools; no exports, fixtures, or private assets.
COPY --chown=node:node build-alternatives.html build-planning.html drop-route-planner.html ev-optimizer.html ev-party.html ev-preparation.html farm-roles.html farm-sustain.html item-drop-review.html resource-readiness.html rock-evidence.html ./
USER node
ENV HOST=0.0.0.0
ENV PORT=8080
EXPOSE 8080
CMD ["node","beta-server.cjs"]
