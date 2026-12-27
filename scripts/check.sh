#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -z "${PYTHON:-}" ]]; then
  if [[ -x .venv/bin/python ]]; then PYTHON=./.venv/bin/python
  elif [[ -x .venv/Scripts/python.exe ]]; then PYTHON=./.venv/Scripts/python.exe
  else PYTHON=python
  fi
fi

printf '%s\n' '=== Backend: lint, tests and API contract ==='
"$PYTHON" -m ruff check .
"$PYTHON" -m ruff format --check .
"$PYTHON" -m pip check
"$PYTHON" -m pytest -q --no-header
"$PYTHON" -m pytest backend/tests/test_contract.py -q
"$PYTHON" -m openapi_spec_validator docs/openapi.json

printf '%s\n' '=== Frontend: lint, types, tests and build ==='
npm --prefix frontend run lint
npm --prefix frontend run typecheck
npm --prefix frontend test
npm --prefix frontend run build
printf '%s\n' '=== All checks passed ==='
