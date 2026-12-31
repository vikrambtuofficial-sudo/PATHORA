# ConsultBaat को Google Play Store पर लाना (step by step)

खर्च: Play Console **$25 (≈ ₹2,100) एक बार** + domain **≈ ₹800–1,000 / साल**। बाकी सब free।
समय: लगभग 3–4 हफ़्ते (नए account पर 14 दिन की testing ज़रूरी है)।

---

## भाग 1 — Domain (हो चुका: consultbaat.com चालू है)
1. GoDaddy / Hostinger / BigRock / Namecheap / Cloudflare में से किसी पर जाएँ।
2. नाम search करें (जैसे `consultbaat.com`) → खरीदें।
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
3. **जान लें:** Personal account में Google Play पर आपका **असली (legal) नाम, देश और developer email सबको दिखता है**। App से Play पर कमाई करें तो पूरा पता भी। Developer name अलग ("ConsultBaat") रख सकते हैं।
4. Prepaid card नहीं चलता। Android 10 या नए फ़ोन पर **Play Console app** से device verify करना होता है (1 मिनट)।
5. Email के लिए ConsultBaat का अलग Gmail रखें, क्योंकि वह सबको दिखेगा।

## भाग 3 — App file (.aab)
बन चुकी है: `android/` फ़ोल्डर से (package `com.consultbaat.app`, Android 16 / API 36, version 1.0)।
- `.aab`, keystore और password repo में **नहीं** हैं। वे मालिक के पास हैं; keystore और password 2 जगह सँभाल कर रखें।
- दोबारा बनाना हो: `versionCode` बढ़ाएँ, फिर `CB_KEYSTORE` और `CB_PASSFILE` देकर `gradle bundleRelease`।
- `/.well-known/assetlinks.json` में upload key का SHA-256 है। Play Console → **App signing** में दिखने वाला **दूसरा SHA-256** भी इसमें जोड़ना ज़रूरी है, वरना app में ऊपर browser bar दिखेगा।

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
- सरकारी जानकारी का नियम: विवरण में "सरकारी app नहीं है" वाली लाइन और आधिकारिक websites के link न हटाएँ।
- AI का नियम: हर AI जवाब के नीचे "🚩 ग़लत जवाब? बताएँ" है; शिकायत Team dashboard के Feedback में आती है।
- App के नाम, icon और feature graphic पर "Free", "Best", "No.1" जैसा न लिखें।
- Payments: Play Store वाली app में wallet, दाम और payment अभी छिपे हैं। Team dashboard → Settings → "मुफ़्त या Paid" से चालू हो सकते हैं। Google का नियम (Play Console Help 10281818): दो लोगों के बीच 1:1 online paid service, जो रिकॉर्ड या दोबारा इस्तेमाल न हो सके, उसमें Google का billing system ज़रूरी नहीं। Chat का पुराना record app में दिखता है, इसलिए चालू करने से पहले Google support से पूछ लें।
- App का नाम बाद में बदल सकते हैं, **Package ID नहीं**।
- Website में कोई भी बदलाव अपने-आप app में भी आ जाता है — हर बार नया .aab नहीं बनाना पड़ता।
