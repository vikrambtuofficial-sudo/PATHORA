# Pathora को Google Play Store पर लाना (step by step)

खर्च: Play Console **$25 (≈ ₹2,100) एक बार** + domain **≈ ₹800–1,000 / साल**। बाकी सब free।
समय: लगभग 3–4 हफ़्ते (नए account पर 14 दिन की testing ज़रूरी है)।

---

## भाग 1 — Domain खरीदें (आप)
1. GoDaddy / Hostinger / BigRock / Namecheap / Cloudflare में से किसी पर जाएँ।
2. नाम search करें (जैसे `pathoracareer.com` या `pathora.in`) → खरीदें।
3. DNS settings में ये records डालें (पुराने `A` / `CNAME` records जो "parked" हों, हटा दें):

   | Type | Name / Host | Value |
   |---|---|---|
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |
   | CNAME | www | vikrambtuofficial-sudo.github.io |

4. Domain का नाम Claude को बताएँ → Claude repo में `CNAME` file और links बदल देगा।
5. GitHub → PATHORA repo → **Settings → Pages** → Custom domain में domain लिखें → Save → कुछ देर बाद **Enforce HTTPS** ✔।
6. **ज़रूरी:** Firebase Console → **Authentication → Settings → Authorized domains → Add domain** → नया domain (और `www.` वाला भी)। इसके बिना Google Login नहीं चलेगा।

## भाग 2 — Play Console account (आप)
1. https://play.google.com/console/signup → **Personal** account (या business हो तो Organization) चुनें।
2. $25 pay करें, PAN / Aadhaar से identity verify करें, फ़ोन नंबर verify करें (1–3 दिन)।

## भाग 3 — App file (.aab) बनाना
1. https://www.pwabuilder.com खोलें → नया domain (या अभी वाला link) डालें → **Start**।
2. **Package for stores → Android → Generate**।
   - Package ID: `com.pathora.app` (यह बाद में कभी नहीं बदलता — सोच कर रखें)
   - App name: Pathora: Gen Z Consultant (Short name: Pathora)
3. Zip download होगी। उसमें `.aab` file (Play पर upload करने के लिए), `signing.keystore` और `signing-key-info.txt` होते हैं।
   **keystore और key-info को सँभाल कर 2 जगह रखें (Google Drive + pen drive)।** यह खो गई तो app update नहीं कर पाएँगे।
4. Zip में `assetlinks.json` भी होती है → Claude को उसका SHA-256 fingerprint बताएँ (यह secret नहीं है) → Claude उसे website पर डाल देगा (`/.well-known/assetlinks.json`), जिससे app में ऊपर browser bar नहीं दिखेगा।
   Play Console → Setup → **App signing** में जो SHA-256 दिखे, वह भी Claude को दें।

## भाग 4 — Play Console में app बनाना
1. **Create app** → नाम, भाषा English, App, Free → घोषणाएँ ✔।
2. **Store listing:** `store/LISTING.md` से नाम / विवरण copy करें; `store/` फ़ोल्डर से icon, feature graphic, screenshots upload करें।
3. **App content** (सब भरना ज़रूरी):
   - Privacy policy: `https://<domain>/privacy.html`
   - Ads: No ads
   - App access: login चाहिए → "All or some functionality is restricted" → test के लिए एक Google account की details दें (या लिखें कि कोई भी Google account से login हो सकता है)
   - Content rating: questionnaire भरें (Education, कोई हिंसा आदि नहीं)
   - Target audience: अगर 10वीं / 12वीं के बच्चे भी users हैं तो 13–15, 16–17, 18+ चुनें (13 से कम नहीं)। इससे कुछ नियम सख़्त होते हैं।
   - Data safety: नीचे देखें।
   - Financial features: "None" (wallet सिर्फ़ इसी service के लिए है)
4. **Testing → Closed testing:** `.aab` upload करें → 12+ testers के Gmail जोड़ें → उन्हें link भेजें, वे app install करके **14 दिन** रखें।
5. 14 दिन बाद **Apply for production** → Google review (कुछ दिन) → Play Store पर live 🎉

## Data safety के जवाब (सुझाव)
- Data collect होता है: **Yes**। Encrypted in transit: **Yes**।
- Personal info: Name, Email (Google login से), Phone number (ज़रूरी नहीं)
- Messages: chat messages (App functionality)
- Financial info: Purchase history (wallet / payments)
- App activity: नहीं / सिर्फ़ ज़रूरी
- Data deletion: **Yes**। App के अंदर: Settings → Delete my account। Web link: `https://<domain>/delete-account.html`
- Shared with third parties: No (Google Firebase / Gemini, Razorpay "service providers" हैं)

## ध्यान दें
- Payments: expert से live बात जैसी services के लिए UPI / Razorpay आम तौर पर चल जाता है; Google review में पूछे तो बताएँ कि यह "real-time one-to-one consultation" है।
- App का नाम बाद में बदल सकते हैं, **Package ID नहीं**।
- Website में कोई भी बदलाव अपने-आप app में भी आ जाता है — हर बार नया .aab नहीं बनाना पड़ता।
