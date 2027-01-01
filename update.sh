set -e
cd "$(dirname "$0")"
git add -A
git diff --cached --quiet || git commit -m "REZKISLAMIC PRO 10.10.2"
git push
echo "OK: https://github.com/mido-lgtm/REZKISLAMIC/actions"
