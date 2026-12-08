# geomon-wegen (4 dec 2026)

Een klein zelfgemaakt OpenStreetMap-kaartje bij Utrecht (`proef.osm`, met wegen, een park en een paar huizen) en wat `tests/gen/geomon_gebieden.py` ervan maakt:
`index.json`, de tegel `17_10` twee wegtegels (`wegen/`) en twee gebouwtegels (`gebouwen/`). Gebruikt door `tests/ui/test-geomon-wegen.mjs`.

Opnieuw maken:

    python3 tests/gen/geomon_gebieden.py tests/fixtures/geomon-wegen/proef.osm /tmp/uit --vak 52.08,5.09,52.12,5.15
    cp /tmp/uit/kaart/index.json /tmp/uit/kaart/17_10.* tests/fixtures/geomon-wegen/ && cp /tmp/uit/kaart/wegen/* tests/fixtures/geomon-wegen/wegen/ && cp /tmp/uit/kaart/gebouwen/* tests/fixtures/geomon-wegen/gebouwen/
