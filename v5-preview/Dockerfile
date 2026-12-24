FROM node:22-bookworm-slim
WORKDIR /app
COPY --chown=node:node index.html v5-*.js icon-192.png icon-512.png beta-server.cjs beta-discord-feed.cjs beta-map-storage.cjs beta-incremental-map-reader.cjs beta-incremental-map-api.cjs beta-incremental-map-active.cjs beta-map-archive.cjs beta-map-catalog.cjs beta-unova-mesh-walk.cjs beta-map-content-links.cjs beta-unova-map-active.cjs beta-region-access.cjs beta-npc-native-links.cjs beta-npc-references.cjs ./
# Only explicitly reviewed standalone tools; no exports, fixtures, or private assets.
COPY --chown=node:node build-alternatives.html build-planning.html drop-route-planner.html ev-optimizer.html ev-party.html ev-preparation.html farm-roles.html farm-sustain.html item-drop-review.html resource-readiness.html rock-evidence.html unova-local-review.html ./
# Exact reviewed farm planner dependencies; no general .mjs wildcard.
COPY --chown=node:node farm-patch-preview-adapter.mjs farm-planning-preview.mjs farm-schedule-adapter.mjs farm-candidate-optimizer.mjs farm-economics-reference.mjs farm-portfolio-reference.mjs ./
COPY --chown=node:node build-hosted-bundles.cjs ./
ARG RAILWAY_GIT_COMMIT_SHA
RUN node build-hosted-bundles.cjs /app && rm build-hosted-bundles.cjs
# Compress only the shipped static text, once at build time; no runtime compressor.
RUN node -e "const fs=require('node:fs'),z=require('node:zlib');for(const f of fs.readdirSync('.'))if(/\\.(html|js|mjs)$/.test(f)){const b=fs.readFileSync(f),g=z.gzipSync(b,{level:6});if(g.length<b.length)fs.writeFileSync(f+'.gz',g,{mode:0o644});const br=z.brotliCompressSync(b,{params:{[z.constants.BROTLI_PARAM_QUALITY]:7}});if(br.length<b.length)fs.writeFileSync(f+'.br',br,{mode:0o644})}"
ENV BETA_PRECOMPRESSED=1
ENV BETA_IMMUTABLE_ASSETS=1
USER node
ENV HOST=0.0.0.0
ENV PORT=8080
EXPOSE 8080
CMD ["node","beta-server.cjs"]
