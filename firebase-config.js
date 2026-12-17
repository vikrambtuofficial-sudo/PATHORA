// Pathora का Firebase project (ये public keys हैं; डेटा की सुरक्षा firestore.rules से होती है)
export const firebaseConfig = {
  apiKey: "AIzaSyBo_W0Ojyhgd_reh1OprxsdE-VW6kPJan4",
  authDomain: "pathora-fac91.firebaseapp.com",
  projectId: "pathora-fac91",
  storageBucket: "pathora-fac91.firebasestorage.app",
  messagingSenderId: "18492793635",
  appId: "1:18492793635:web:1fc08bcaa522909d8f6296"
};

// App Check (reCAPTCHA Enterprise) का site key। Firebase में AI Logic पर App Check "Enforce" है तो यह भरना ज़रूरी है,
// वरना Pathora AI जवाब नहीं देगा। तरीका SETUP.md में "Pathora AI" वाले हिस्से में।
export const appCheckKey = "";
