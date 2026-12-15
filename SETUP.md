# Pathora: Website + PWA (Firebase)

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
4. **Web app जोड़ें:** Project settings (⚙️) → Your apps → `</>` Web → नाम Pathora → जो `firebaseConfig` मिले, उसकी values **firebase-config.js** में चिपकाएँ।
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
7. **अपना domain जोड़ें:** Hosting → Add custom domain → `askpathora.com` → जो DNS records दिखें, उन्हें domain वाली कंपनी (GoDaddy/Hostinger आदि) में डालें। SSL (https) अपने-आप लग जाएगा।
   - फिर Authentication → Settings → **Authorized domains** में `askpathora.com` जोड़ें, वरना Login नहीं चलेगा।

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

- ऊपर header में: ☰ (प्रोफ़ाइल), Pathora logo, **EN | हिं** बटन, 👛 wallet बैलेंस (+ दबाकर recharge), 💬 chat।
- App खुलते ही **English** में रहता है। हिं दबाने पर पूरा app हिंदी में हो जाता है और यह पसंद फ़ोन में याद रहती है (Profile → Language में भी बदल सकते हैं)।
- नीचे tab bar: **Home · Chat · Call · Services**।
- Home: search, गोल shortcuts (Enquiry, Guidance, Experts, Report, Recharge), "पहली Chat मुफ़्त" banner, recharge banner, My sessions, top experts, field से खोजें।
- Chat / Call tab: experts की list (फ़ोटो, field, भाषा, अनुभव, ₹/मिनट, Chat या Call बटन)। किसी expert पर Chat दबाने से उनका नाम chat में जुड़ जाता है और टीम inbox में दिखता है।
- Profile: My request, Wallet, Support chat, Explore, Language, notifications, Privacy, Logout, टीम dashboard।
- नोट: privacy.html अभी सिर्फ़ हिंदी में है।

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
- **Payment** अभी manual (UPI + टीम activate) है। Automatic payment (Razorpay) के लिए server (Blaze plan) और Razorpay KYC चाहिए। Play Store पर app डालने से पहले Google Play की payment policy देख लें।


Play Store के लिए यही PWA, Bubblewrap/TWA से Android app बनेगा (Google Play Console: एक बार की फ़ीस)।
