#!/usr/bin/env bash
# Builds deploy/build/rupeewise-lambda.zip: the AWS template, the app and its dependencies.
# Only what is named here goes in, so .env never does.
set -euo pipefail
cd "$(dirname "$0")/.."

unset PYTHONPATH # ROS sets it, which confuses pip.
PYTHON="$PWD/.venv/bin/python"
RUNTIME=3.14 # Keep in step with Runtime in template.yaml.
OUT=deploy/build

rm -rf "$OUT"
mkdir -p "$OUT/api"
cp deploy/template.yaml "$OUT/"
cp -r app "$OUT/api/"
"$PYTHON" -m pip install --quiet --no-compile --target "$OUT/api" -r requirements.txt \
  --platform manylinux_2_28_x86_64 --platform manylinux2014_x86_64 \
  --python-version "$RUNTIME" --implementation cp --only-binary=:all:
find "$OUT/api" -name __pycache__ -type d -prune -exec rm -rf {} +

# Lambda cannot save compiled files, so shipping them makes the first load quicker.
if "$PYTHON" -c "import sys; sys.exit('%d.%d' % sys.version_info[:2] != '$RUNTIME')"; then
  "$PYTHON" -m compileall -q --invalidation-mode unchecked-hash "$OUT/api"
fi

(cd "$OUT" && "$PYTHON" -m zipfile -c rupeewise-lambda.zip template.yaml api)
echo "Built backend/$OUT/rupeewise-lambda.zip"
