# Direct APK CI/CD Setup Guide (GitHub Actions)

This project includes a ready-to-run GitHub Actions workflow at `.github/workflows/android-apk.yml` plus an **in-app update banner** that checks GitHub Releases automatically when users are online.

---

## 1. Push to GitHub
```powershell
cd c:\Users\User\Documents\Reusables\cse-reviewer-app
git init
git add .
git commit -m "Initial CSE Reviewer PH release"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```
Every push to `main` automatically builds a debug APK and attaches it under **Actions → Artifacts**.

---

## 2. Generate a Release Keystore (One-Time)
Signing all releases with the **same keystore** lets users install updates over the existing app **without losing their progress, bookmarks, or spaced-repetition history**:

```powershell
keytool -genkey -v -keystore cse-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias cse-key
```
*(Keep `cse-release.jks` safe and NEVER commit it to Git!)*

Encode it to Base64 for GitHub Secrets:
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("cse-release.jks")) | Set-Clipboard
```

---

## 3. Add 4 GitHub Repository Secrets
Go to **GitHub Repo → Settings → Secrets and variables → Actions → New repository secret**:

| Secret Name | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | Base64 string copied above |
| `ANDROID_KEYSTORE_PASSWORD` | Your keystore password |
| `ANDROID_KEY_ALIAS` | `cse-key` |
| `ANDROID_KEY_PASSWORD` | Your key password |

---

## 4. Ship an Update in One Command
Whenever you add new questions, lectures, or UI improvements:
```powershell
git add .
git commit -m "Add new CSE questions"
git tag v1.1.0
git push origin main --tags
```
GitHub Actions will:
1. Build the signed `cse-reviewer-ph-v1.1.0.apk` with `VITE_GITHUB_REPO` baked in.
2. Publish a **GitHub Release** with the APK attached.
3. Users who already have the app installed will automatically see an **"Update Available (v1.1.0) — Download APK"** banner on the Home screen when online!
