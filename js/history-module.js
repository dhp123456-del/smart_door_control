// ============================================================
//  MODULE LỊCH SỬ - THÊM VÀO CUỐI dashboard.js
//  Lưu mọi sự kiện cửa vào Firestore để persist qua reload
// ============================================================

const HISTORY_COLLECTION = "door_history";

async function saveHistoryEvent(status, method, note = "") {
    try {
        // Đảm bảo gọi trực tiếp từ đối tượng firebase toàn cục
        const firestoreAuth = firebase.auth();
        const firestoreDB = firebase.firestore();
        
        const user = firestoreAuth.currentUser;
        await firestoreDB.collection(HISTORY_COLLECTION).add({
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
            status:    status,
            method:    method,
            note:      note,
            uid:       user ? user.uid   : "anonymous",
            user:      user ? (user.displayName || user.email) : "Hệ thống",
        });
    } catch (e) {
        console.warn("Lỗi ghi lịch sử Firestore:", e);
    }
}

// ---- HOOK VÀO CÁC HÀM HIỆN TẠI ----
const _originalOnMessageArrived = onMessageArrived;
window.onMessageArrived = function(message) {
    _originalOnMessageArrived(message);

    const payload = message.payloadString;
    if (message.destinationName !== topic_status) return;

    if (payload.startsWith("DOOR_OPENED_")) {
        const src = payload.replace("DOOR_OPENED_", "");
        const methodMap = { KEYPAD: "PIN_KEYPAD", RFID: "RFID", WEB: "PIN_WEB" };
        const noteMap   = { KEYPAD: "MỞ BẰNG BÀN PHÍM PHẦN CỨNG", RFID: "MỞ BẰNG THẺ RFID", WEB: "MỞ TỪ XA QUA WEB" };
        saveHistoryEvent("OPEN", methodMap[src] || src, noteMap[src] || "");
    }
    else if (payload === "DOOR_CLOSED") {
        saveHistoryEvent("CLOSED", "SYSTEM", "CỬA TỰ ĐỘNG ĐÓNG");
    }
    else if (payload.startsWith("ACCESS_DENIED_")) {
        const src = payload.replace("ACCESS_DENIED_", "");
        const noteMap = { KEYPAD: "SAI MẬT KHẨU TỪ BÀN PHÍM", RFID: "THẺ TỪ KHÔNG HỢP LỆ" };
        saveHistoryEvent("DENIED", src, noteMap[src] || "TỪ CHỐI TRUY CẬP");
    }
};

const _originalOpenDoor = openDoor;
window.openDoor = function() {
    _originalOpenDoor();
    if (lastActionSource === "Mã PIN (Trình duyệt Web)") {
        saveHistoryEvent("OPEN", "PIN_WEB", "MỞ BẰNG MÃ PIN TRÊN TRÌNH DUYỆT");
    } else if (lastActionSource === "Nút Mở Khẩn Cấp (Web)") {
        saveHistoryEvent("OPEN", "EMERGENCY", "NÚT MỞ KHẨN CẤP TRÊN WEB");
    }
};

const _originalSubmitPin = submitPin;
window.submitPin = function() {
    const pinBefore = currentPin;
    _originalSubmitPin();
    if (pinBefore !== dynamicPIN && pinBefore.length >= 4) {
        saveHistoryEvent("DENIED", "PIN_WEB", "NHẬP SAI MÃ PIN TRÊN TRÌNH DUYỆT");
    }
};

window.addEventListener('DOMContentLoaded', () => {
    const footer = document.querySelector('.footer');
    if (footer) {
        const histBtn = document.createElement('a');
        histBtn.href = "history.html";
        histBtn.textContent = "Xem lịch sử";
        histBtn.style.cssText = `
            margin-left: 16px; color: var(--accent, #2563eb); font-weight: 600; text-decoration: none;
            font-size: 13px; padding: 4px 10px; border: 1px solid var(--accent, #2563eb);
            border-radius: 6px; transition: background .2s;
        `;
        histBtn.onmouseenter = () => histBtn.style.background = "rgba(37,99,235,.1)";
        histBtn.onmouseleave = () => histBtn.style.background = "transparent";
        footer.appendChild(histBtn);
    }
});