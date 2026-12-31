FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv ca-certificates && rm -rf /var/lib/apt/lists/* \
    && python3 -m venv /opt/publisher-venv
ENV PATH="/opt/publisher-venv/bin:${PATH}" PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app/publisher
COPY tools/private-map-publisher/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY --chown=node:node tools/private-map-publisher/*.py ./
COPY --chown=node:node v5-preview/beta-unova-map-active.cjs v5-preview/beta-map-archive.cjs v5-preview/beta-map-catalog.cjs v5-preview/beta-map-content-links.cjs v5-preview/beta-region-access.cjs v5-preview/v5-guide-arrival-references.js /app/reader/
USER node
RUN UNOVA_TEST_READER_DIR=/app/reader python -m unittest discover -p '*_test.py'
# No HTTP server, exposed port, public endpoint, credentials or map assets.
# Hard ceiling and no restart loop; one run processes at most one candidate in each queue.
CMD ["timeout","--signal=TERM","--kill-after=10s","900s","python","map_publish_tick.py","--reader-dir","/app/reader","--apply"]
