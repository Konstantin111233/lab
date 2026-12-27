#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -z "${PYTHON:-}" ]]; then
  if [[ -x .venv/bin/python ]]; then PYTHON=./.venv/bin/python
  elif [[ -x .venv/Scripts/python.exe ]]; then PYTHON=./.venv/Scripts/python.exe
  else PYTHON=python
  fi
fi

"$PYTHON" - "${1:-http://127.0.0.1:8000}" <<'PY'
import json
import sys
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from uuid import UUID, uuid4

base = sys.argv[1].rstrip('/')


def call(method, path, expected, data=None):
    body = json.dumps(data).encode() if data is not None else None
    request = Request(base + path, data=body, method=method)
    if body is not None:
        request.add_header('Content-Type', 'application/json')
    try:
        response = urlopen(request, timeout=10)
    except HTTPError as error:
        response = error
    with response:
        if response.status != expected:
            raise RuntimeError(f'{method} {path}: expected {expected}, got {response.status}')
        UUID(response.headers['X-Request-ID'])
        payload = response.read()
        return json.loads(payload) if payload else None


course_id = task_id = None
try:
    assert call('GET', '/api/health', 200)['status'] == 'ok'
    print('1. Liveness: OK')
    assert call('GET', '/api/health/ready', 200)['database'] == 'ok'
    print('2. Readiness: OK')
    contract = call('GET', '/openapi.json', 200)
    assert contract['openapi'].startswith('3.1.') and '/api/tasks' in contract['paths']
    print('3. OpenAPI: OK')

    name = f'Smoke {uuid4()}'
    course_id = call('POST', '/api/courses', 201, {'name': name, 'color': '#2563EB'})['id']
    data = {'title': name, 'course_id': course_id, 'due_at': '2030-01-03T12:00:00Z'}
    task_id = call('POST', '/api/tasks', 201, data)['id']
    print('4. Task creation: OK')
    tasks = call('GET', f'/api/tasks?course_id={course_id}', 200)
    assert [task['id'] for task in tasks] == [task_id] and tasks[0]['title'] == name
    print('5. Filtered list: OK')
    problem = call('POST', '/api/tasks', 422, {**data, 'title': ''})
    assert set(problem) == {'detail', 'code'} and problem['code'] == 'validation_failed'
    print('6. Validation: OK')
    assert call('DELETE', f'/api/tasks/{task_id}', 204) is None
    task_id = None
    assert call('GET', f'/api/tasks?course_id={course_id}', 200) == []
    print('7. Deletion: OK')
finally:
    try:
        if task_id is not None:
            call('DELETE', f'/api/tasks/{task_id}', 204)
    finally:
        if course_id is not None:
            call('DELETE', f'/api/courses/{course_id}', 204)
print('=== SMOKE PASSED ===')
PY
