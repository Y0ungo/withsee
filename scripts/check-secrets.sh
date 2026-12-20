#!/usr/bin/env bash
# 저장소에 올라가면 안 되는 파일·키가 있는지 검사한다. CI와 커밋 전에 실행.
#   bash scripts/check-secrets.sh          # 지금 추적 중인 파일 검사
#   bash scripts/check-secrets.sh --history # 모든 커밋 기록까지 검사
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
fail=0

NAME_RE='(^|/)\.env($|\.)|\.pem$|\.key$|(^|/)id_(rsa|ed25519)|\.p12$|\.pfx$|\.keystore$|\.jks$|(^|/)credentials(\.json)?$|serviceAccount.*\.json$|firebase-adminsdk-.*\.json$|(^|/)\.aws/|(^|/)\.npmrc$|application-secret\.yml$|config/secrets\.yml$|settings\.local\.(py|json)$|wp-config\.php$|\.sqlite3?$|\.db$|\.sql$|\.log$'
KEY_RE='sk-ant-[A-Za-z0-9_-]{10,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----'

if [[ "${1:-}" == "--history" ]]; then
  files=$(git log --all --name-only --pretty=format: | sort -u | grep -v '^$' || true)
  content=$(git log --all -p || true)
else
  files=$(git ls-files)
  content=$(git ls-files -z | xargs -0 cat 2>/dev/null || true)
fi

bad_names=$(echo "$files" | grep -v '^\.env\.example$' | grep -E "$NAME_RE" || true)
if [[ -n "$bad_names" ]]; then
  echo "올리면 안 되는 파일이 있습니다:"; echo "$bad_names"; fail=1
fi
bad_keys=$(echo "$content" | grep -oE "$KEY_RE" | sort -u || true)
if [[ -n "$bad_keys" ]]; then
  echo "키로 보이는 문자열이 있습니다 (앞 12자만 표시):"; echo "$bad_keys" | cut -c1-12; fail=1
fi
if [[ $fail -eq 0 ]]; then echo "보안 검사 통과: 민감 파일·키 없음"; fi
exit $fail
