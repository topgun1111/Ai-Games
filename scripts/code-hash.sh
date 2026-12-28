#!/usr/bin/env bash
# Sitenin kodunun özeti: not dosyaları (COORDINATION.md, README.md, docs/) sayılmaz.
# Aynı özet = aynı site. İş akışı bunu "bu kod zaten test edildi mi" ve "ana dal gerçekten değişti mi" diye sorarken kullanır.
# Liste, .github/workflows/engine.yml içindeki paths-ignore ile aynı kalmalıdır.
set -euo pipefail
git ls-tree -r "${1:-HEAD}" | { grep -vP '\t(COORDINATION\.md$|README\.md$|docs/)' || true; } | sha256sum | cut -c1-40
