#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
REPO=REZKISLAMIC
KS="$HOME/rezk.keystore"

pkg install -y git gh openjdk-17

if ! gh auth status >/dev/null 2>&1; then
  gh auth login -h github.com -p https -w -s workflow
else
  gh auth refresh -h github.com -s workflow
fi
gh auth setup-git
USER_NAME=$(gh api user -q .login)

if gh repo view "$USER_NAME/$REPO" >/dev/null 2>&1; then
  echo "المستودع $REPO لسه موجود. امسحه من الموقع وشغّل السكربت تاني."
  exit 1
fi

while true; do
  read -rsp "كلمة سر مفتاح التوقيع (6 حروف أو أكتر): " KPASS; echo
  if [ ${#KPASS} -lt 6 ]; then echo "قصيرة."; continue; fi
  export KPASS
  if [ -f "$KS" ]; then
    keytool -list -keystore "$KS" -alias rezk -storepass:env KPASS >/dev/null 2>&1 && break
    echo "كلمة السر غلط للمفتاح الموجود."
  else
    keytool -genkeypair -keystore "$KS" -alias rezk -keyalg RSA -keysize 2048 -validity 10000 \
      -dname "CN=MOHAMEDREZK" -storepass:env KPASS -keypass:env KPASS
    break
  fi
done

[ -d .git ] || git init -b main
git config user.name >/dev/null || git config user.name "$USER_NAME"
git config user.email >/dev/null || git config user.email "$USER_NAME@users.noreply.github.com"
git add -A
git diff --cached --quiet || git commit -m "REZKISLAMIC 5.0.0"

gh repo create "$REPO" --public --source . --remote origin
base64 -w0 "$KS" | gh secret set KEYSTORE_B64
printf '%s' "$KPASS" | gh secret set KEYSTORE_PASSWORD
git push -u origin main

echo "تم. تابع البناء هنا: https://github.com/$USER_NAME/$REPO/actions"
