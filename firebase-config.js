// Pathora का Firebase project (ये public keys हैं; डेटा की सुरक्षा firestore.rules से होती है)
export const firebaseConfig = {
  apiKey: "AIzaSyBo_W0Ojyhgd_reh1OprxsdE-VW6kPJan4",
  authDomain: "pathora-fac91.firebaseapp.com",
  projectId: "pathora-fac91",
  storageBucket: "pathora-fac91.firebasestorage.app",
  messagingSenderId: "18492793635",
  appId: "1:18492793635:web:1fc08bcaa522909d8f6296",
  // App Check (reCAPTCHA v3) की "site key" यहाँ डालें, तभी AI चलेगा अगर App Check में AI Logic enforce है (SETUP.md देखें)
  appCheckKey: "6LcvD0wuAAAAALX--BWHhTAQobDvURDsoLkYwj3o",
  // Fraud Defense (reCAPTCHA Enterprise) की key हो तो true करें
  appCheckEnterprise: false
};
