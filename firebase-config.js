// ConsultBaat का Firebase project (ये public keys हैं; डेटा की सुरक्षा firestore.rules से होती है)
export const firebaseConfig = {
  apiKey: "AIzaSyBo_W0Ojyhgd_reh1OprxsdE-VW6kPJan4",
  authDomain: "pathora-fac91.firebaseapp.com",
  projectId: "pathora-fac91",
  storageBucket: "pathora-fac91.firebasestorage.app",
  messagingSenderId: "18492793635",
  appId: "1:18492793635:web:1fc08bcaa522909d8f6296",
  // App Check: Fraud Defense (reCAPTCHA Enterprise) की site key; इसके बिना AI नहीं चलेगा क्योंकि AI Logic पर App Check enforce है (SETUP.md देखें)
  appCheckKey: "6LdECEwuAAAAAJgP-RKlJeah0qlqTvBeF-G8_fry",
  // true = Fraud Defense (reCAPTCHA Enterprise) key; false = पुरानी reCAPTCHA v3 key
  appCheckEnterprise: true
};
