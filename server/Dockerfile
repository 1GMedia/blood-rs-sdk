# syntax=docker/dockerfile:1

# The program that runs the game world.
ARG WORLD=app.game.main
ARG BLOOD_VERSION=0.0.26

# === BUILD ===

FROM debian:trixie-slim AS build
ARG WORLD
ARG BLOOD_VERSION

# Blood links its programs with Clang.
RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,target=/var/lib/apt,sharing=locked \
    apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates clang curl git lld

RUN curl -fsSL "https://github.com/anomalyco/blood/raw/v${BLOOD_VERSION}/tools/install/install.sh" -o /tmp/install.sh && \
    sh /tmp/install.sh --version "${BLOOD_VERSION}"
ENV PATH="/root/.blood/bin:${PATH}"

# The folders of the repository keep their places, because the programs look for one another's
# files with relative paths: ../content, ../webclient/out.
WORKDIR /opt
COPY workspace.blood package.lock ./
COPY bots ./bots
COPY mcp ./mcp
COPY sdk ./sdk
COPY wiki ./wiki
COPY server ./server

# The compile cache makes a rebuild after a small change quick.
RUN --mount=type=cache,target=/root/.cache/blood \
    mkdir -p /opt/bin && \
    blood pkg fetch && \
    blood build "${WORLD}" -o /opt/bin/world && \
    blood build gateway.main -o /opt/bin/gateway && \
    blood build packer.main -o /opt/bin/packer && \
    blood build packer.admin.main -o /opt/bin/admin && \
    blood build app.migrate.main -o /opt/bin/migrate

# The web client: out/standard, out/bot and out/viewer. out/ is not shipped from the build context
# (see .dockerignore), so that the image can't serve a stale client.
RUN --mount=type=cache,target=/root/.cache/blood \
    blood pkg fetch && cd /opt/server/webclient && blood run client.build.main

# The settings come from the environment, or from data/config/world.json.
RUN cd /opt/server/engine && BUILD_VERIFY=false /opt/bin/packer build

# === RUN ===

FROM debian:trixie-slim

# sqlite3 is for operators, who look into the databases by hand.
RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,target=/var/lib/apt,sharing=locked \
    apt-get update && apt-get install -y --no-install-recommends \
    bash ca-certificates sqlite3

WORKDIR /opt/server
RUN mkdir -p gateway

COPY --from=build /opt/bin /opt/bin
COPY --from=build /opt/server/content ./content
COPY --from=build /opt/server/webclient/out ./webclient/out
COPY --from=build /opt/server/engine/public ./engine/public
COPY --from=build /opt/server/engine/view ./engine/view
COPY --from=build /opt/server/engine/data ./engine/data

EXPOSE 8080/tcp
EXPOSE 43594/tcp
EXPOSE 7780/tcp

# Entrypoint script to ensure persistent data is on the volume
COPY --chmod=755 <<'EOF' /opt/server/entrypoint.sh
#!/bin/bash
set -e

# === DATABASE ===
# Symlink db.sqlite to persistent volume
if [ ! -L /opt/server/engine/db.sqlite ]; then
    rm -f /opt/server/engine/db.sqlite
    ln -s /opt/server/data/db.sqlite /opt/server/engine/db.sqlite
fi

# Run migrations (idempotent - only applies pending migrations)
echo "Running database migrations..."
cd /opt/server/engine && /opt/bin/admin backup-playtime /opt/server/data
# `pending` only reads, so a container restarts after a crash even while a replicator
# (Litestream) holds the database open.
if /opt/bin/migrate pending --database /opt/server/data/db.sqlite; then
    echo "No pending migrations."
else
    /opt/bin/migrate deploy --database /opt/server/data/db.sqlite
fi

# === PLAYER SAVES ===
# Create players directory on volume if it doesn't exist
mkdir -p /opt/server/data/players

# The volume is the only source of saves. Anything the image shipped is local dev
# state that slipped past .dockerignore: never merge it in, or a stranger who
# registers one of those names gets that character (v191 seeded ~140 test saves).
if [ -d /opt/server/engine/data/players ] && [ ! -L /opt/server/engine/data/players ]; then
    echo "WARNING: image contains engine/data/players ($(find /opt/server/engine/data/players -name '*.sav' | wc -l) saves) - discarding"
    rm -rf /opt/server/engine/data/players
fi

# Create symlink for player saves
mkdir -p /opt/server/engine/data
if [ ! -L /opt/server/engine/data/players ]; then
    rm -rf /opt/server/engine/data/players
    ln -s /opt/server/data/players /opt/server/engine/data/players
fi

# === START GATEWAY SERVICE ===
# Supervised: the engine runs as PID 1, so if the gateway dies the container stays
# "healthy" while SDK connectivity is silently dead until a redeploy. Respawn it
# instead, with a short backoff so a crash-on-boot can't spin the CPU.
echo "Starting gateway service on port 7780..."
(
    cd /opt/server/gateway
    while true; do
        # The entrypoint uses set -e: capture failure in a conditional so the
        # supervisor survives a gateway crash and reaches the retry.
        if /opt/bin/gateway; then
            gateway_exit=0
        else
            gateway_exit=$?
        fi
        echo "[entrypoint] Gateway exited (code $gateway_exit), restarting in 2s..." >&2
        sleep 2
    done
) &

# === START GAME SERVER ===
cd /opt/server/engine
exec /opt/bin/world
EOF

CMD ["/opt/server/entrypoint.sh"]
