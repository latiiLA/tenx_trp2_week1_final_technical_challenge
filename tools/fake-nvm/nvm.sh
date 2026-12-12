# Stub so Harbor's Pi runner can `source ~/.nvm/nvm.sh` when skip_install=true.
# Real Node+Pi live in /opt/harbor-pi (mounted Linux bundle).
export PATH="/opt/harbor-pi/bin:${PATH:-/usr/bin:/bin}"
hash -r 2>/dev/null || true
