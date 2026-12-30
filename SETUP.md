# ConsultBaat: Website + PWA (Firebase)

## फ़ाइलें
| फ़ाइल | काम |
|---|---|
| index.html | पूरी website (design) |
| app.js | Login, Enquiry, मेरी Request, टीम डैशबोर्ड, रिपोर्ट |
| firebase-config.js | **यहाँ अपनी Firebase keys भरनी हैं** |
| firestore.rules | डेटा की सुरक्षा (कौन क्या देख/लिख सकता है) |
| firebase.json | Firebase Hosting की सेटिंग |
| manifest.webmanifest, sw.js, icons/ | PWA (मोबाइल पर app की तरह इंस्टॉल) |
| privacy.html | Privacy Policy का ड्राफ़्ट (भरकर जाँच करवाएँ) |

## सेटअप (लगभग 30 मिनट, एक बार)
1. **Firebase project बनाएँ:** console.firebase.google.com → Add project → नाम `pathora` (Google Analytics बंद रख सकते हैं)।
2. **Login चालू करें:** Build → Authentication → Get started → Sign-in method → **Google** → Enable → Save।
3. **Database बनाएँ:** Build → Firestore Database → Create database → location **asia-south1 (Mumbai)** → Production mode।
4. **Web app जोड़ें:** Project settings (⚙️) → Your apps → `</>` Web → नाम ConsultBaat → जो `firebaseConfig` मिले, उसकी values **firebase-config.js** में चिपकाएँ।
5. **कंप्यूटर पर Firebase CLI:** Node.js इंस्टॉल करें, फिर terminal में:
   ```
   npm install -g firebase-tools
   firebase login
   cd pathora-web
   firebase use --add        (अपना project चुनें)
   firebase deploy           (rules + website दोनों चढ़ जाएँगे)
   ```
   आपकी website `https://<project-id>.web.app` पर चलने लगेगी।
6. **खुद को टीम में जोड़ें:**
   - website पर Google से Login करें।
   - Firebase Console → Authentication → Users में अपना **User UID** कॉपी करें।
   - Firestore → Start collection → नाम `admins` → Document ID = आपका UID → कोई भी एक field (जैसे `name: "Vikram"`) → Save।
   - पेज refresh करें, "टीम डैशबोर्ड" दिखने लगेगा। टीम के हर सदस्य के लिए यही करें।
7. **अपना domain जोड़ें:** Hosting → Add custom domain → `consultbaat.com` → जो DNS records दिखें, उन्हें domain वाली कंपनी (GoDaddy/Hostinger आदि) में डालें। SSL (https) अपने-आप लग जाएगा।
   - फिर Authentication → Settings → **Authorized domains** में `consultbaat.com` जोड़ें, वरना Login नहीं चलेगा।

## PWA (मोबाइल app)
- https वाली website खोलने पर Android Chrome में "📲 App इंस्टॉल करें" बटन या "Add to Home screen" आता है।
- iPhone पर: Safari → Share → **Add to Home Screen**।
- Website में बदलाव करें तो `sw.js` में `pathora-v1` को `pathora-v2` कर दें, ताकि सबके फ़ोन में नया version आए।

## डेटा की सुरक्षा (firestore.rules)
- छात्र सिर्फ़ अपनी Enquiry लिख/पढ़ सकता है; मोबाइल नंबर 10 अंकों का होना ज़रूरी, 18 से कम पर अभिभावक का नाम ज़रूरी।
- स्टेटस/रिपोर्ट सिर्फ़ टीम लिखती है; छात्र अपनी रिपोर्ट पढ़ता है।
- टीम के नोट्स सिर्फ़ टीम देखती है। कोई खुद को टीम में नहीं जोड़ सकता।
- ये सब नियम Firebase emulator पर 15 test से जाँचे गए हैं।

## खर्च
Firebase का free (Spark) plan शुरुआत के लिए काफ़ी है। ज़्यादा traffic पर ही Blaze (pay-as-you-go) की ज़रूरत पड़ेगी। Domain का खर्च अलग।
(ये बातें अनुमान हैं, Firebase की pricing page पर ताज़ा सीमाएँ देख लें।)

## App जैसा layout + English / हिंदी

- ऊपर header में: ☰ (प्रोफ़ाइल), ConsultBaat logo, **EN | हिं** बटन, 👛 wallet बैलेंस (+ दबाकर recharge), 💬 chat।
- App खुलते ही **English** में रहता है। हिं दबाने पर पूरा app हिंदी में हो जाता है और यह पसंद फ़ोन में याद रहती है (Profile → Language में भी बदल सकते हैं)।
- नीचे tab bar: **Home · Chat · Call · Services**।
- Home: search, गोल shortcuts (Enquiry, Guidance, Experts, Report, Recharge), "पहली Chat मुफ़्त" banner, recharge banner, My sessions, top experts, field से खोजें।
- Chat / Call tab: experts की list (फ़ोटो, field, भाषा, अनुभव, ₹/मिनट, Chat या Call बटन)। किसी expert पर Chat दबाने से उनका नाम chat में जुड़ जाता है और टीम inbox में दिखता है।
- Profile: My request, Wallet, Support chat, Explore, Language, notifications, Privacy, Logout, टीम dashboard।
- नोट: privacy.html अभी सिर्फ़ हिंदी में है।

## Razorpay online payment (automatic)

छात्र UPI / Card / Net Banking से pay करता है → Razorpay पैसा लेता है → हमारा server (Cloud Functions) payment की signature जाँचता है → Wallet में पैसा / Chat-Video सेशन / Plan **अपने-आप** चालू, छात्र को Chat में संदेश। टीम को कुछ नहीं करना। UPI + UTR वाला manual तरीका backup में रहता है।

फ़ाइलें: `functions/` (server code), `firebase.json`, `.firebaserc`। दाम हमेशा server पर site settings से लिया जाता है, browser से नहीं, इसलिए कोई दाम बदलकर कम pay नहीं कर सकता।

**एक बार का setup:**
1. **Razorpay account:** razorpay.com पर sign up → KYC (PAN, bank account) पूरा करें। पहले **Test mode** में चलाएँ।
2. **Keys:** Razorpay Dashboard → Account & Settings → **API Keys** → Generate. Key ID (`rzp_test_...`) और Key Secret सँभाल कर रखें (Secret किसी को न भेजें, code में न डालें)।
3. **Firebase Blaze plan:** Firebase Console → ⚙️ → Usage and billing → **Blaze** (card जोड़ना होता है; इतने छोटे इस्तेमाल पर आम तौर पर free limit में ही रहता है। Budget alert ₹100 का लगा दें)।
4. **कंप्यूटर पर** (Node.js 22 + Firebase CLI):
   ```
   npm install -g firebase-tools
   firebase login
   cd PATHORA            (यह repo)
   cd functions && npm install && cd ..
   firebase functions:secrets:set RAZORPAY_KEY_ID        (Key ID paste करें)
   firebase functions:secrets:set RAZORPAY_KEY_SECRET    (Key Secret paste करें)
   firebase functions:secrets:set RAZORPAY_WEBHOOK_SECRET  (अपना बनाया कोई लंबा password, step 5 में यही डालें)
   firebase deploy --only functions,firestore:rules
   ```
   Deploy के बाद `rzpWebhook` का URL दिखेगा, जैसे `https://asia-south1-pathora-fac91.cloudfunctions.net/rzpWebhook`।
5. **Webhook:** Razorpay Dashboard → Account & Settings → **Webhooks** → Add → URL ऊपर वाला → Secret वही जो step 4 में `RAZORPAY_WEBHOOK_SECRET` रखा → events: **payment.captured** और **order.paid** → Save। (इससे छात्र payment के तुरंत बाद app बंद कर दे तो भी पैसा जुड़ जाता है।)
6. Razorpay → Settings → **Payment capture** = Automatic रखें (default यही है)।
7. **चालू करें:** Team dashboard → ⚙️ Settings → **"Online payment (Razorpay) चालू"** ✔ → Save।
8. **Test:** Test mode keys से ₹10 का Top-up करें (Razorpay के test card / test UPI `success@razorpay`)। Wallet में ₹10 आए, और Payments tab में "Online payments" में दिखे।
9. सब ठीक हो तो Razorpay में **Live mode** keys बनाएँ, step 4 की दोनों key वाली `secrets:set` फिर चलाएँ (Live keys के साथ), Live mode में भी webhook जोड़ें, और फिर `firebase deploy --only functions`।

**ध्यान दें:** Razorpay हर payment पर लगभग 2% fee काटता है। Refund Razorpay Dashboard से करें और फिर Wallet ठीक करने के लिए Firestore में `wallet/<UID>` का `bal` हाथ से घटाएँ।

## ConsultBaat AI (टीम offline हो तो AI जवाब दे) + Online status

- आप Team dashboard खोलकर (PIN से unlock) रखते हैं तो छात्रों को **"● Online"** दिखता है। Dashboard बंद / lock हो तो "Offline"।
- टीम offline हो और Settings में AI चालू हो, तो छात्र के हर संदेश पर **🤖 ConsultBaat AI** (Google Gemini) तुरंत जवाब देता है। Team inbox में AI के जवाब भी दिखते हैं; आप कभी भी बीच में आकर जवाब दे सकते हैं।
- AI सिर्फ़ चालू सेशन (पहली free chat / paid / plan) में जवाब देता है, Live (मिनट वाले) में नहीं।
- AI सिर्फ़ **"Graduation के बाद"** और **"Professional"** वाले छात्रों को जवाब देता है (Google की शर्तें 18 साल से कम उम्र वालों के लिए सेवा की अनुमति नहीं देतीं)। 10वीं/12वीं वालों को टीम खुद जवाब देगी।
- हर सेशन में AI **ज़्यादा से ज़्यादा 4 जवाब** देता है, और उन्हीं में छात्र से पूरी basic details पूछता है: नाम, कक्षा, शहर, **क्या करना चाहते हैं**, परीक्षा / कोर्स, **करियर का लक्ष्य**, **ज़िंदगी में क्या चाहते हैं**, पसंद का दिन-समय, Chat / Call / Video। फिर AI एक **Student File** (report) बना देता है।
- छात्र Chat page पर **"📋 मेरी File"** में ख़ुद भी details भर / बदल सकता है (10वीं/12वीं वाले भी, जिन्हें AI जवाब नहीं देता)।
- **टीम:** Team dashboard → 💬 Chat में ऊपर "Slot का इंतज़ार कर रही files" दिखती हैं। किसी छात्र की chat खोलें → ऊपर **Student File** (AI का summary + details) → **⬇ File download करें** → तारीख़-समय और Chat / Call / Video चुनकर **"सेव करें और छात्र को बताएँ"**। छात्र को chat में संदेश जाता है (Video हो तो link भी), और उसकी File में slot दिखता है।
- हर छात्र को दिन में 25 AI जवाब तक।

**चालू करने के steps (free, कोई card नहीं):**
1. Firebase Console → बाएँ menu **AI Logic** (Build → AI Logic) → **Get started**।
2. **Gemini Developer API** चुनें (free / Spark plan) → आगे बढ़ें → Enable। (अपनी तरफ़ से API key कहीं डालनी नहीं है, Firebase ख़ुद सँभालता है।)
3. Team dashboard → ⚙️ Settings → **"टीम offline हो तो ConsultBaat AI जवाब दे"** ✔ → Save। AI model ख़ाली छोड़ें (default `gemini-2.5-flash`)। अगर कभी Google यह model बंद करे तो वहाँ नया नाम लिखें (Firebase AI Logic के page पर दिखता है)।
4. Test: Dashboard बंद करके किसी दूसरे account से "Graduation के बाद" चुनकर free chat शुरू करें → कुछ सेकंड में AI का जवाब आना चाहिए।
5. (सलाह) Firebase → **App Check** चालू करें ताकि कोई और आपकी AI limit इस्तेमाल न कर सके। **ध्यान:** App Check में AI Logic को *Enforce* करने से पहले नीचे वाला "App Check जोड़ें" ज़रूर करें, वरना AI बिल्कुल जवाब नहीं देगा ("App Check token is invalid")।

**AI जवाब नहीं दे रहा? (App Check)**
- **तुरंत ठीक करें:** Firebase Console → **App Check** → **APIs** tab → **Firebase AI Logic** → **Unenforce**। कुछ मिनट में AI फिर चलने लगेगा।
- **पक्का तरीक़ा (App Check चालू रखते हुए):**
  (पुराना "reCAPTCHA Classic / v3" अब Firebase में नहीं जुड़ता, इसलिए **Fraud Defense** (reCAPTCHA Enterprise) इस्तेमाल होता है।)
  1. https://console.cloud.google.com/security/recaptcha?project=pathora-fac91 → **Keys** → **Create key** → type **Web** → domains: `vikrambtuofficial-sudo.github.io`, `localhost` (बाद में `consultbaat.com`) → Create key → **Key ID** copy करें।
  2. Firebase Console → App Check → **Apps** → PATHORA web app → **Fraud Defense** → वही key paste → Save (status *Registered*)।
  3. `firebase-config.js` में `appCheckKey` में वही key और `appCheckEnterprise: true` → deploy।
  4. नया domain (जैसे `consultbaat.com`) जोड़ें तो Fraud Defense key के Domain list में भी जोड़ें, वरना उस domain पर AI नहीं चलेगा।
  5. App Check → Metrics में "Verified requests" दिखने लगें, तभी Firebase AI Logic को **Enforce** करें।
- Team account से login होने पर AI fail हो तो toast में असली वजह दिखती है (App Check / API बंद / limit / model)।
- अगर Settings वाला model Google बंद कर दे, तो app अपने-आप `gemini-3.5-flash-lite` आज़माता है।

**ध्यान दें:** Free tier में रोज़ की limit होती है; ज़्यादा इस्तेमाल पर AI कुछ देर के लिए जवाब नहीं देगा और छात्र को "टीम जल्द जवाब देगी" दिखेगा। Free tier में Google डेटा को अपने products सुधारने में इस्तेमाल कर सकता है (Privacy Policy में लिखा है)।

## Experts की खोज
- Home या Experts page पर "doctor", "NEET", "IAS", "bank", "डॉक्टर", "सेना" जैसे शब्द लिखें → उसी field के experts खुलते हैं।
- किसी expert के नाम / फ़ोटो पर tap करें → उनकी पूरी profile (अनुभव, भाषा, शहर, about, दाम) और Chat / Call बटन।

## Expert → छात्र को PPT / PDF भेजना
### ऐप की अपनी PPT लाइब्रेरी (305 विषय, हिंदी + English)
1. Expert या Team dashboard → छात्र की chat खोलें। छात्र के सवाल से मिलती PPT input के ठीक ऊपर दिखती है: दबाते ही चली जाती है।
2. ख़ुद खोजने के लिए **"📊 PPT / PDF भेजें"** → keyword लिखें (जैसे `12वीं maths`, `after BCA`, `NEET 400`) या section चुनें → **PDF भेजें**।
3. Profile → **PPT लाइब्रेरी**: सारी PPT देखें, PDF बाहर share करें, PPT download करें।
4. हर PDF में 6 A4 पेज हैं: पहले 3 हिंदी (आँकड़े और तुलना → रास्ते और चार्ट → checklist और parents के सवाल), फिर वही 3 English।
5. PDF बदलनी हो तो `scripts/ppt/brief/` में: `data-hi.json` / `data-en.json` (हर विषय की जानकारी), `advice.txt` (सलाह), `groups.txt` (checklist, राजस्थान के रास्ते, parents के सवाल), `panels.txt` (चार्ट के आँकड़े और स्रोत) बदलें, फिर `FONTS=<@fontsource/poppins/files> node scripts/ppt/brief/build.js [id]`। इससे `ppt/pdf/<id>.pdf`, पेज की फ़ोटो `ppt/s/<id>-h1…e3.webp` और cover `<id>-c0/c1.webp` बनते हैं। नया विषय हो तो `ppt/index.json` में entry भी जोड़ें। (`ppt/` की फ़ाइलें public website पर हैं: link जानने वाला कोई भी खोल सकता है।)

### अपने फ़ोन की File सीधे भेजना
1. **एक बार का काम:** Firebase Console → Firestore Database → Rules → `firestore.rules` की पूरी फ़ाइल चिपकाएँ → Publish। इसके बिना file नहीं जाएगी।
2. छात्र की chat → **"📊 PPT / PDF भेजें"** → **"📱 मेरे फ़ोन से"** → File चुनें → नाम देखें → **छात्र को भेजें**।
3. PDF, PPT, Word, Excel या फ़ोटो, 5 MB तक। इससे बड़ी file link से भेजें।
- File Firestore में `chats/<छात्र>/files` में रहती है (free plan में कुल 1 GB)। इसे सिर्फ़ वह छात्र, उसका expert और टीम खोल सकती है।

### कोई दूसरी File (Google Drive link)
1. PPT / PDF को Google Drive (या Google Slides / OneDrive / Canva) पर डालें → **Share** → General access: **"Anyone with the link"** → **Copy link**।
2. Team dashboard → **Chat** → छात्र की chat खोलें → **"📊 PPT / PDF भेजें"** → **"📱 मेरे फ़ोन से"** → **"File बड़ी है? link भेजें"** → File का नाम + link paste करें (चाहें तो संदेश) → **Send to student**।
3. छात्र को chat में file का card दिखता है (tap करके खुलती है) और Chat page पर **"📂 Files from your expert"** में सारी files एक जगह मिलती हैं।
- Link `https://` से शुरू होना चाहिए। Link private होगा तो छात्र खोल नहीं पाएगा।
- (फ़ोन से सीधे file upload के लिए Firebase Storage चाहिए, जो Blaze plan पर ही मिलता है; अभी link वाला तरीका free है।)

## Paid chat: 5 मिनट free, फिर ₹2 / ₹5 / ₹7 प्रति मिनट, और Expert session booking

- **Paid शुरू करना:** Team dashboard → Settings → "Chat is free" का ✔ **हटाएँ** → Save। अब हर student को पहले 5 मिनट free, फिर प्रति मिनट।
- **प्रति मिनट दाम (Chat):** Class 10/12 = ₹2, Graduation के बाद = ₹5, Professional/बाकी = ₹7। Settings की "Live rate" table में यही भरें (पहले से 5/10/20 भरा हो तो बदलकर 2/5/7 करें) → Save।
- 5 मिनट ख़त्म होने पर student को "⏱ Chat जारी रखें ₹2/min" का button दिखता है। Yes करते ही हर मिनट wallet से पैसे कटते हैं; student कभी भी रोक सकता है।
- **Expert session:** हर expert अपनी session fee और मिनट (15–60) ख़ुद अपने Expert dashboard में रखता है (या आप Experts → Edit में भरें)। Student profile पर "Book session ₹X" दबाता है → Yes → wallet से पूरी fee तुरंत कटती है और chat सीधे उसी expert से जुड़ जाती है, उतने मिनट के लिए।
- **Booked session कैसे चलता है:** pay होते ही chat उसी expert से जुड़ जाती है (7 दिन तक बात कर सकते हैं, समय तय करने के लिए)। Expert अपने dashboard में:
  - **🕒 Set time / meeting link:** सेशन की तारीख़-समय और (चाहें तो) Zoom / Google Meet / Teams link डालता है। यह सिर्फ़ pay करने वाले छात्र को chat के ऊपर दिखता है। WhatsApp या दूसरे link नहीं डल सकते।
  - **▶️ Start session now:** दबाते ही दोनों के लिए 30 (या जितने) मिनट का timer शुरू।
  - **📹 Video call in app:** ConsultBaat app के अंदर ही video call (कोई Zoom ज़रूरी नहीं)। छात्र या expert कोई भी call कर सकता है, दूसरे को "Join" आता है। कुछ mobile network पर app वाली video न जुड़े तो Zoom/Meet link काम आएगा।
- **हिसाब:** Team → Experts → **💰 Session bookings**: किस expert के कितने session और कितने रुपये। इसी से expert को उसका हिस्सा दें। Expert अपने dashboard में अपनी bookings देखता है।
- **AI:** अब team online हो तब भी AI जवाब देता है, जब तक student ने कोई ख़ास expert नहीं चुना। Expert Available/Busy हो, booked session चल रहा हो, या team/expert ने पिछले 15 मिनट में जवाब दिया हो तो AI चुप रहता है। AI की report और Enquiry के हिसाब से "आपके लिए Experts" सुझाए जाते हैं (chat में और "My request" page पर), वहीं से Choose या Book करें।
- Rules बदले हैं: merge के बाद `firestore.rules` फिर से Publish करें।

## Business model: Free chat, Categories, Ratings, Expert joining

- **Chat अभी पूरी तरह free:** Team dashboard → Settings → "Chat is free" (✔ = free)। ✔ रहने पर कोई time limit नहीं, कोई दाम (₹/min) नहीं दिखता, wallet छिपा रहता है। बाद में paid करना हो तो ✔ हटा दें और Save करें: तब पहले 5 मिनट free, फिर expert के दाम पर।
- **Home पर 2 रास्ते:** 👩‍🏫 *Expert चुनें* (Direct Consultation) और 📝 *अपनी समस्या बताएँ* (Managed Consultation: छात्र अपनी file भरता है, टीम Chat में expert assign करती है)।
- **Categories:** Education & Career, Admission & Coaching, Govt Jobs & Civil Services, Love & Relationship, Wellness, Life & Personal Growth, Business और Agriculture (जल्द)। Category पर tap करने से उसी के experts दिखते हैं। नए experts जोड़ते समय सही Field चुनें (Love / Wellness भी)।
- **Expert card (AstroTalk जैसा):** हर expert पर ⭐ rating, कितने सेशन हुए, और status दिखता है: 🟢 *Available* (expert ने Live किया), 🟠 *Busy* (expert अभी किसी छात्र को जवाब दे रहा है, 10 मिनट तक), ⚪ *Offline*। सेशन की गिनती अपने-आप बढ़ती है जब expert किसी नए छात्र को पहली बार जवाब देता है। Expert के पहले के सेशन जोड़ने हों तो Experts → Edit → "ConsultBaat से पहले के सेशन" में नंबर भरें।
- **AI chat:** अब सभी छात्रों के लिए (Class 10/12 भी), जब टीम offline हो और expert Live न हो। एक chat में 10 जवाब; आख़िरी जवाब में "report तैयार है, हमारा expert संपर्क करेगा" और Enquiry form का link जाता है।
- **Rating:** expert के जवाब के बाद छात्र Chat में ⭐ rating दे सकता है। Profile और cards पर ★ औसत दिखता है।
- **Expert joining:** Home → "क्या आप expert हैं? अभी जुड़ें" (link: `https://consultbaat.com/#join`)। Expert Gmail से login करके form भरता है (मोबाइल, fields, अनुभव, documents link)।
  Team dashboard → Experts → **📥 Expert applications** में: documents खोलें → *Interview* → *Probation* → **✅ Approve** (इससे expert बन जाता है और उसका Gmail login जुड़ जाता है; फिर उसका दाम भरें) या *Reject*। Applicant अपनी application का status ख़ुद देख सकता है।
- Rules बदले हैं: merge के बाद `firestore.rules` फिर से Firebase में Publish करें।

## Expert login (expert ख़ुद जवाब दे, पर सब ConsultBaat के ज़रिए)
**Expert जोड़ना (टीम):** Team dashboard → Experts → expert पर ✏️ Edit (या + Add expert) → **"Expert का Gmail"** में उनका Gmail लिखें → Save। उनका दाम (Chat ₹/मिनट, Video ₹/मिनट) भी ज़रूर भरें, नहीं तो वे Live शुरू नहीं कर पाएँगे।

**Expert कैसे जवाब देगा:**
1. Expert फ़ोन / laptop पर website खोले → उसी Gmail से **Login**।
2. ऊपर photo → Profile → **🧑‍🏫 Expert dashboard**।
3. **"3 घंटे के लिए Live हों"** दबाए → छात्रों को "● Live now" / "⚡ Connect now" दिखेगा।
4. नीचे उन छात्रों की list आती है जिन्होंने उन्हें चुना या जिन्हें टीम ने सौंपा (Chat → छात्र की chat → "Expert" चुनें → **Assign**)।
5. छात्र पर tap → जवाब लिखें, **📎 PPT भेजें**, **▶️ Live Chat / 📹 Video Call शुरू करें** (उनके अपने दाम पर, छात्र के Wallet से कटेगा), **⏹ End**।

**पैसा और नंबर सुरक्षित:**
- छात्र हमेशा ConsultBaat को pay करता है (Wallet / UPI / Razorpay)। Expert को पैसा आप देते हैं (जैसे हर हफ़्ते, उनका हिस्सा)।
- Expert छात्र का फ़ोन, email, wallet, enquiry या Student File नहीं देख सकता — सिर्फ़ पहला नाम और chat।
- Chat में फ़ोन नंबर, WhatsApp, email, UPI ID, Instagram वगैरह भेजना **बंद** है (छात्र और expert दोनों के लिए; server rules से भी)। छात्र का "Call-back" नंबर सिर्फ़ टीम की Student File में जाता है।
- Expert सिर्फ़ चालू (free 5 मिनट / paid / Live) सेशन में लिख सकता है, और Live तभी शुरू होता है जब छात्र के Wallet में पैसे हों।
- Video Call का link हर बार app ही बनाता है और chat में भेजता है।
- टीम सारी chats देख सकती है। Expert के साथ लिखित समझौता (नियम तोड़ने पर हटाना) ज़रूर करें।

## Consultant Live + छात्र अपना expert चुने
- Team dashboard → **Experts** tab → ऊपर **"🟢 Who is live now?"** → जो consultant अभी बात कर सकता है उसके नाम पर tap करें → 3 घंटे के लिए **● Live** (दोबारा tap = बंद)।
- Live consultant की card / profile पर **"⚡ Connect now"** बटन दिखता है; उनका card सबसे ऊपर आता है। छात्र tap करे → chat में वही consultant चुना जाता है और AI चुप रहता है (consultant जवाब देगा)।
- छात्र की **My file** बनते ही (AI या form से) नीचे **"Experts for you"** list आती है — उसके field के consultants। छात्र **Choose** करे → team को file में **"Student chose: नाम"** और Inbox में 👩‍🏫 नाम दिखता है।
- Slot देते समय message में "with <consultant>" अपने-आप लिखा जाता है।
- नई rules ज़रूर publish करें (consultant चुनना / live इन्हीं से चलता है)।

## नए features (Consultants, Chat, Video Call, Subscription)
इन्हें चालू करने के लिए **नई firestore.rules ज़रूर publish करें**: Firebase Console → Firestore Database → Rules → `firestore.rules` की पूरी फ़ाइल चिपकाएँ → Publish (या `firebase deploy --only firestore:rules`)। इसके बिना नए features "permission" error देंगे।

### छात्र का रास्ता
1. **पहली Chat मुफ़्त:** छात्र चुनता है "आप कौन हैं" (10वीं/12वीं · Graduation के बाद · Professional) और "किस बारे में" (कौनसी Coaching join करूँ · सरकारी नौकरी की तैयारी · वैसे ही), फिर Chat शुरू।
2. टीम बात पूरी होने पर सेशन बंद करती है।
3. **Wallet + मिनट के हिसाब से Live (AstroTalk जैसा):** छात्र UPI से Wallet Top-up करता है (₹50 / 100 / 200 / 500 या कोई भी रक़म) → टीम Payments tab में Activate करती है → छात्र "⏱ Live Chat" या "📹 Live Video Call" की request भेजता है (कम से कम 3 मिनट का balance चाहिए) → टीम Chat में **"▶️ शुरू"** दबाती है → हर मिनट Wallet से पैसा कटता है, टाइमर दोनों तरफ़ दिखता है → कोई भी "⏹ ख़त्म करें" दबाए, या balance ख़त्म हो तो Live अपने-आप रुक जाता है।
   - टीम के "शुरू" दबाने से पहले कोई पैसा नहीं कटता।
   - Video Call में छात्र का app पीछे चला जाता है, इसलिए टीम के "ख़त्म" दबाने पर बाक़ी मिनटों का हिसाब (जितना wallet में है) अपने-आप हो जाता है।
   - शुरुआती दाम प्रति मिनट: 10वीं/12वीं Chat ₹5 / Video ₹8 · Graduation के बाद ₹10 / ₹15 · Professional ₹20 / ₹30। **ये सिर्फ़ उदाहरण हैं, सेटिंग्स में अपने दाम रखें।**
4. **या पूरा सेशन एक दाम में:** Chat या Video Call, शुरुआती दाम ₹19 / ₹49 / ₹99 (सेटिंग्स में बदल सकते हैं)। छात्र UPI से pay करके UTR भेजता है, टीम Activate करती है।
मुफ़्त Chat एक छात्र को एक ही बार मिलती है। यह नियम database के rules में भी लागू है, इसलिए कोई छेड़छाड़ करके दोबारा मुफ़्त नहीं ले सकता।

सब कुछ **टीम डैशबोर्ड** के tabs से संभलता है:
| Tab | काम |
|---|---|
| 📋 Enquiry | पहले जैसा। Editor में अब **📹 Video Call link** (Google Meet / Zoom डालें या "Jitsi link बनाएँ" दबाएँ) और "💬 इस छात्र से Chat करें" बटन है। |
| 💬 Chat | सभी छात्रों की Chat; 🔔 = Live की request, ⏱ = Live चल रहा है, 🔴 = नया संदेश, 🟢 = सेशन चालू। छात्र का Wallet balance और "▶️ Live Chat / Video शुरू", "⏹ Live ख़त्म करें" बटन यहीं हैं। बात पूरी होने पर **"✅ सेशन पूरा करें"** दबाएँ, फिर छात्र को आगे बात के लिए Pay करना होगा। "🔓 सेशन खोलें" से बिना payment भी खोल सकते हैं। "📹 Video link भेजें" से Jitsi link सीधे Chat में जाता है। |
| 👩‍🏫 Consultants | Consultant जोड़ें/बदलें: नाम, field (एक से ज़्यादा), अनुभव, भाषा, फ़ोटो link। छात्र "Consultants" पेज पर field-wise खोजते हैं और वहीं से Enquiry या Chat करते हैं। |
| 💳 Payments | छात्र UPI से pay करके UTR भेजता है (Top-up / सेशन / Plan) → यहाँ bank से मिलाकर **Activate** करें। Top-up का पैसा Wallet में जुड़ जाता है। Chat / Video का सेशन अपने-आप खुलता है और छात्र को संदेश जाता है (Video के लिए link के साथ)। ग़लत हो तो ❌ Reject। |
| ⚙️ सेटिंग्स | Call नंबर, WhatsApp नंबर, UPI ID, **Live का प्रति मिनट दाम**, **हर सेशन का दाम** (10वीं/12वीं, Graduation के बाद, Professional; Chat और Video अलग) और ज़रूरत हो तो लंबे Plans। |

ध्यान दें:
- **Chat notification** तभी आती है जब app/website खुली हो (या background tab में हो)। App बंद होने पर भी notification (push) के लिए Firebase Blaze plan + Cloud Functions चाहिए।
- **Jitsi (meet.jit.si)** पर meeting शुरू करने वाले को (टीम) एक बार Google से login करना पड़ सकता है; छात्र सीधे जुड़ जाता है।
- **Top-up अभी manual है** (छात्र UTR भेजता है, टीम verify करती है)। Razorpay से अपने-आप Top-up के लिए Blaze plan + server + Razorpay KYC चाहिए।
- Live का पैसा काटना और समय बढ़ाना database rules से सुरक्षित है: छात्र न balance बढ़ा सकता है, न बिना पैसे कटे समय ले सकता है।
- **Payment:** Razorpay से automatic (ऊपर "Razorpay online payment" देखें), साथ में UPI + UTR manual तरीका backup में। Play Store पर app डालने से पहले Google Play की payment policy देख लें।


Play Store के लिए यही PWA, Bubblewrap/TWA से Android app बनेगा (Google Play Console: एक बार की फ़ीस)।

## Feedback (Help & support / Home)
छात्र "ConsultBaat को बेहतर बनाने में मदद करें" box से feedback भेजते हैं; टीम Team dashboard → **📣 Feedback** tab में देखती है।
इसके लिए एक बार नए rules deploy करें: `firebase deploy --only firestore:rules` (वरना feedback सेव नहीं होगा)।

## मुफ़्त Guide, टेस्ट और गड़बड़ी की रिपोर्ट (29 दिसंबर 2026)

- Login के बाद सारी 305 Guide (PPT/PDF) और 58 टेस्ट सबको दिखते हैं। Chat में सवाल से मिलती Guide और टेस्ट अपने-आप जाते हैं (AI बंद हो तब भी)।
- **Rules बदले हैं:** `firestore.rules` फिर से Firebase Console में Publish करें, तभी गड़बड़ी दर्ज होगी।
- App कहाँ टूटी, यह `errs` में दर्ज होता है: सिर्फ़ file, line और प्रकार; नाम, uid या संदेश कभी नहीं। देखें: `python3 scripts/health.py`
- Privacy की जाँच: `node scripts/rules/check.mjs` (Firestore emulator पर)।
- नया version निकालें तो `app.js` का `APPV` और `sw.js` का `pathora-v…` दोनों साथ बदलें।
