#!/usr/bin/env python3
"""Build the standalone app: python3 tools/build.py <artifact index.html> [out=index.html]
Takes the Workout page published in Claude and swaps Claude's built-in storage for this browser's own (tools/shim.js)."""
import sys, pathlib
here = pathlib.Path(__file__).parent
src = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
out = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else here.parent / "index.html")
shim = (here/"shim.js").read_text(); xlsx = (here/"xlsx.full.min.js").read_text().replace("</script","<\\/script")
cdn = '<script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>'
assert cdn in src, "unexpected page: Excel script tag not found"
src = src.replace(cdn, "<script>"+shim+"</script>\n<script>"+xlsx+"</script>", 1)
src = src.replace("✓ Saved to the cloud", "✓ Saved on this device")
head = ('<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png">'
        '<link rel="icon" type="image/png" href="icon-192.png"><meta name="apple-mobile-web-app-capable" content="yes">'
        '<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Workout">'
        '<meta name="theme-color" content="#111827">')
src = src.replace("<head>", "<head>"+head, 1)
out.write_text(src, encoding="utf-8"); print("wrote", out, len(src))
