// ============================================================
//  CẤU HÌNH FIREBASE DÙNG CHUNG
// ============================================================
const firebaseConfig = {
    apiKey:            "AIzaSyDd-CtpgTFBnoxUbYhZO1meK712PE10b2A",
    authDomain:        "host-30f93.firebaseapp.com",
    projectId:         "host-30f93",
    storageBucket:     "host-30f93.firebasestorage.app",
    messagingSenderId: "610886244968",
    appId:             "1:610886244968:web:8ef8d7b2450cf79d3eb9dd"
};

// Khởi tạo Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db   = firebase.firestore();