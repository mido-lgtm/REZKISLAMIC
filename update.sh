set -e
cd "$(dirname "$0")"
command -v python >/dev/null || pkg install -y python
[ -s www/js/pages.js ] || python get_pages.py
git add -A
git diff --cached --quiet || git commit -m "REZKISLAMIC PRO 10.11.3"
git pull --rebase
git push
echo "OK: https://github.com/mido-lgtm/REZKISLAMIC/actions"
