# Gem Block Pop (v1.1.0) — Complete Roman Urdu Guide

Bhai, aapki game **Gem Block Pop** ab mukammal **Professional Play Store Level** par tayyar hai — aur sab kuch **100% Free Tools** se banaya gaya hai (koi paid subscription ya heavy software bilkul use nahi hua!).

---

## 🌟 Game Mein Kya Kya Shamil Hai?
1. **10x10 Sleek Puzzle Board:** Bara play area + choti glossy tiles + Block-Blast style color-matched line-clear preview + zero double-overlap drag!
2. **60 FPS Gem Shatter Particles:** Jab bhi line clear ho, Hammer chale, ya Bomb phate — chamakdar gem sparks udte hain.
3. **Auto-Save & Continue System:** Classic mode mein har chal auto-save hoti hai. App band bhi ho jaye to Home screen par **`CONTINUE`** button se wahi game wapas khulegi!
4. **50 Adventure Saga Levels (4 Chapters):** *Crystal Meadows*, *Glacial Peaks*, *Royal Vault*, aur *Grandmaster Trials* — Ruby, Emerald, Diamond aur 2-Layer Ice challenges ke sath.
5. **Lucky Spin Wheel:** Rozana 1 Free Spin + Din mein 3 Extra Rewarded Ad Spins (AdMob kamaai barhane ka best feature!).
6. **Player Ranks & 12 Achievements:** *Rookie Popper* se *Grandmaster* tak XP progression + Trophies par free Coins inam!
7. **4 Power-Ups:** **1x1 Hammer 🔨**, **3x3 Bomb 💣**, **Rotate 🔄**, aur **Fresh Tray 🎲**.
8. **4 Themes + Procedural Audio & Relaxing Music:** *Royal Gem*, *Classic Wood*, *Neon Cyber*, aur *Candy Pop* + har theme ka alag sound aur soothing background music toggle!
9. **Custom Android Icons, Splash Screen & Play Store Kit:**
   - Asli Android Adaptive Icons aur Splash Screens (`android/app/src/main/res/` mein lag chuke hain).
   - Play Store `512x512` Icon, `1024x500` Feature Graphic, aur ready-to-paste Description **`play-store-assets/`** folder mein rakhi hai!
   - Privacy Policy (`public/privacy-policy.html`) aur `public/app-ads.txt` bhi tayyar hain.

---

## 🖥️ 1. Apne PC ya Mobile Browser Par Abhi Kaise Check Karein?
Terminal mein `D:\Project APK` ke andar ye command chalayein:
```bash
npm run dev
```
- **PC par:** Browser mein `http://localhost:5173` kholein.
- **Apne Mobile Phone par (Bina APK banaye bhi turant check karne ke liye):** Agar PC aur Mobile ek hi Wi-Fi par hain, to mobile Chrome mein `http://192.168.2.2:5173` kholein (terminal mein jo Network URL aaye) — aur Chrome menu se **"Add to Home Screen / Install App"** bhi kar sakte hain!

---

## 📱 2. Free Cloud Se Asli `.APK` aur Play Store `.AAB` Kaise Banayein? (Zero PC Load!)
Aapke PC ki RAM aur Hard Disk bachane ke liye GitHub ka free server aapke liye `.apk` aur `.aab` banayega:

1. [github.com](https://github.com) par ek free account banayein aur **New Repository** banayein (maslan `gem-block-pop`).
2. `D:\Project APK` mein PowerShell khol kar ye commands chalayein:
   ```powershell
   git init
   git add .
   git commit -m "Gem Block Pop v1.1.0 Professional Release"
   git branch -M main
   git remote add origin https://github.com/AAPKA_USERNAME/gem-block-pop.git
   git push -u origin main
   ```
3. GitHub repository par upar **Actions** tab kholein — wahan **Build Android APK & Play Store AAB** khud chal parega!
4. Sirf **3 se 4 minute** mein green tick aa jayega. Us workflow run ke neeche **`GemBlockPop-Android-Builds`** zip download karein. Uske andar 3 files milengi:
   - `app-debug.apk` / `app-release.apk` → WhatsApp/USB se apne Android mobile mein bhej kar seedha install karein!
   - `app-release.aab` → Google Play Console par upload karne wali official file!

---

## 💰 3. Google AdMob Se Asli Kamaai Kaise Shuru Karein?
Abhi game mein **Google Official Safe Test IDs** lagi hain taake testing ke dauran aapka AdMob account 100% mehfooz rahe.
Jab aap Play Store par dalne lagein:

1. [admob.google.com](https://admob.google.com) par free account banayein aur **Gem Block Pop** add karein.
2. Wahan 3 Ad Units banayein: **Banner**, **Interstitial**, aur **Rewarded**.
3. Sirf **2 files** mein apni IDs dalein:
   - **`android/app/src/main/res/values/strings.xml`** → `admob_app_id` mein apni App ID (`ca-app-pub-XXXX~YYYY`) dalein.
   - **`src/config/appConfig.ts`** → `useTestAds: false` karein aur `productionIds` mein teeno Ad Unit IDs paste kar dein.
4. Dobara `git push` karein — nayi `.aab` file aapki asli AdMob ads ke sath tayyar ho jayegi!
