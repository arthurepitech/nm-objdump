# The image the subject check builds the delivered binaries in: Debian bookworm, the release the
# golden outputs and the fixtures come from. Debian's gcc neither fortifies nor protects the
# stack by default (Ubuntu's does), so the functions recorded are the ones the project's own
# Makefile and flags produce. Pinned by digest; Dependabot proposes updates.
FROM debian:bookworm@sha256:b67460dbc208490b4a9bc304fbf64bdbba683ac535343686e2fe5639eeffd9e6
# The versions come from the Debian release of the image; functions.json records the compiler.
# hadolint ignore=DL3008
RUN apt-get update \
    && apt-get install -y --no-install-recommends binutils gcc libc6-dev make python3 \
    && rm -rf /var/lib/apt/lists/*
