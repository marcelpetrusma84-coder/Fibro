#!/usr/bin/env bash
# installeer-testomgeving.sh (11 dec 2026, Marcel: "Tijns werk makkelijker maken"): zet alles klaar om ALLE tests zelf
# te draaien, ook de browsertests (Chrome), net als op GitHub (.github/workflows/tests.yml).
#
# Voor Codex: zet in de instellingen van je Codex-omgeving bij "Setup script":
#     bash tests/tools/installeer-testomgeving.sh
# Daarna kan Codex vóór een pull request zelf draaien:
#     node tests/tools/klaar.mjs --browser
# Op je eigen computer (Linux/Mac) werkt hetzelfde commando.
set -e
cd "$(dirname "$0")/../.."

echo "== Node-hulpjes (voor de tests van de pushfunctie)"
npm install --no-save --no-package-lock typescript@5 @electric-sql/pglite@0.6.1 >/dev/null

echo "== Playwright (de browser-besturing voor de browsertests)"
python3 -m pip install -q playwright==1.* 2>/dev/null || python3 -m pip install -q --break-system-packages playwright==1.*

echo "== Chrome"
# Lukt het installeren van de extra pakketten niet (geen rechten of storing), dan alleen Chrome zelf.
timeout 300 python3 -m playwright install --with-deps chromium || python3 -m playwright install chromium

echo "== Klaar. Probeer: node tests/tools/klaar.mjs --browser"
