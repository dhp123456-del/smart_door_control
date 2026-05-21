// ============================================================
//  LOGIC TRANG BẢNG ĐIỀU KHIỂN & MQTT
// ============================================================

// --- Xác thực & Chế độ Sáng/Tối ---
// --- Xác thực & Chào hỏi cá nhân hóa ---
// --- Xác thực, Chào hỏi & Phân quyền hệ thống ---
auth.onAuthStateChanged(async user => {
    if (!user) { 
        window.location.href = "login.html"; 
    } else { 
        const displayName = user.displayName || user.email.split('@')[0];
        document.getElementById('user-name').textContent = displayName;

        const avatarUrl = user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=2563eb&color=fff&rounded=true&bold=true&size=128`;
        document.getElementById('user-avatar').src = avatarUrl;

        const hour = new Date().getHours();
        let greeting = (hour >= 5 && hour < 12) ? "Chào buổi sáng," 
                   : (hour >= 12 && hour < 18) ? "Chào buổi chiều," 
                   : (hour >= 18 && hour < 22) ? "Chào buổi tối," 
                   : "Cú đêm thức khuya thế,";
        document.getElementById('greeting-time').textContent = greeting;

        // --- BẮT ĐẦU PHÂN QUYỀN (RBAC) ---
        // --- BẮT ĐẦU PHÂN QUYỀN (RBAC) ---
        try {
            // Đặt email độc quyền của bạn tại đây
            console.log("Email đang đăng nhập là:", user.email);
            const ADMIN_EMAIL = "dhp@gmail.com"; 
            
            let finalRole = 'user'; // Mặc định ai đăng nhập cũng chỉ là user

            // Kiểm tra: Chỉ cấp quyền 'admin' nếu khớp chính xác email của bạn
            if (user.email === ADMIN_EMAIL) {
                finalRole = 'admin';
            } else {
                // Nếu không phải bạn, vẫn lấy dữ liệu từ Firestore để xem họ là 'user' hay 'child'
                const doc = await db.collection('users').doc(user.uid).get();
                if (doc.exists) {
                    const dbRole = doc.data().role;
                    // Chặn đứng mọi nỗ lực gán mác admin từ database nếu không đúng email
                    if (dbRole === 'admin') {
                        console.warn("Cảnh báo: Phát hiện tài khoản mạo danh admin!");
                        finalRole = 'user'; 
                    } else if (dbRole === 'child') {
                        finalRole = 'child';
                    }
                }
            }

            applyPermissions(finalRole);

        } catch(e) {
            console.log("Lỗi tải quyền hạn:", e);
        }
    }
});

// Hàm kiểm soát hiển thị dựa trên chức vụ
// Hàm kiểm soát hiển thị dựa trên chức vụ (ĐÃ SỬA CHUẨN)
// Hàm kiểm soát hiển thị dựa trên chức vụ (ĐÃ CẬP NHẬT)
function applyPermissions(role) {
    const badge = document.getElementById('role-badge');
    const pinArea = document.querySelector('.pin-area');
    const btnEmergency = document.getElementById('btn-open');
    const divider = document.querySelector('.divider');
    const adminPanel = document.getElementById('admin-panel'); 
    const btnEditAdmin = document.getElementById('btn-edit-admin'); // Nút mới thêm

    if (badge) badge.style.display = "inline-block";

    if (role === 'admin') {
        if (badge) { badge.textContent = 'ADMIN'; badge.className = 'role-badge admin'; }
        if (pinArea) pinArea.style.display = 'block';
        if (btnEmergency) btnEmergency.style.display = 'block';
        if (divider) divider.style.display = 'block';
        if (adminPanel) adminPanel.style.display = 'block'; 
        if (btnEditAdmin) btnEditAdmin.style.display = 'inline-block'; // Hiện nút trên web chính
    } 
    else if (role === 'user') {
        if (badge) { badge.textContent = 'USER'; badge.className = 'role-badge user'; }
        if (pinArea) pinArea.style.display = 'block';
        if (btnEmergency) btnEmergency.style.display = 'none';
        if (divider) divider.style.display = 'none';
        if (adminPanel) adminPanel.style.display = 'none'; 
        if (btnEditAdmin) btnEditAdmin.style.display = 'none';
    } 
    else if (role === 'child') {
        if (badge) { badge.textContent = 'TRẺ EM'; badge.className = 'role-badge child'; }
        if (pinArea) pinArea.style.display = 'none';
        if (btnEmergency) btnEmergency.style.display = 'none';
        if (divider) divider.style.display = 'none';
        if (adminPanel) adminPanel.style.display = 'none'; 
        if (btnEditAdmin) btnEditAdmin.style.display = 'none';
    }
}

function doLogout() { auth.signOut().then(() => window.location.href = "login.html"); }

function toggleTheme() {
    const isDark = document.getElementById('theme-toggle').checked;
    if (isDark) { document.body.classList.add('dark-mode'); localStorage.setItem('theme', 'dark'); } 
    else { document.body.classList.remove('dark-mode'); localStorage.setItem('theme', 'light'); }
}

window.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.getElementById('theme-toggle').checked = true;
        document.body.classList.add('dark-mode');
    }
});

// --- Âm thanh ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playBeep(type = 'normal') {
    if (audioCtx.state === 'suspended') { audioCtx.resume(); }
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    oscillator.connect(gainNode); gainNode.connect(audioCtx.destination);
    if (type === 'normal') {
        oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(800, audioCtx.currentTime); 
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
        oscillator.start(); oscillator.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'error') {
        oscillator.type = 'triangle'; oscillator.frequency.setValueAtTime(300, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
        oscillator.start(); oscillator.stop(audioCtx.currentTime + 0.3);
    } else if (type === 'success') {
        oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(1200, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
        oscillator.start(); oscillator.stop(audioCtx.currentTime + 0.5);
    }
}

// --- Bàn phím PIN ---
let currentPin = "", lastActionSource = "";
let dynamicPIN = "1234"; // Đổi thành biến động để có thể đồng bộ với ESP32

function updateDots() {
    document.querySelectorAll('.dot-indicator').forEach((dot, index) => {
        if (index < currentPin.length) dot.classList.add('filled');
        else dot.classList.remove('filled');
    });
}

function pressKey(num) { 
    if (currentPin.length < 8) { // Mở rộng lên 8 số cho khớp với ESP32
        currentPin += num; 
        updateDots(); 
        playBeep('normal'); 
    } 
}

function clearPin() { 
    currentPin = ""; 
    updateDots(); 
    playBeep('normal'); 
}

function submitPin() {
    // Lấy các element trên giao diện
    const dotContainer = document.querySelector('.pin-dots') || document.querySelector('.pin-area');
    const doorFrame = document.getElementById("door-hardware-frame");
    const btnSubmit = document.getElementById("btn-submit-pin");
    const feedback = document.getElementById("pin-feedback");

    if (currentPin.length < 4) {
        playBeep('error');
        return;
    }

    if (btnSubmit) btnSubmit.disabled = true;

    // So sánh với dynamicPIN đã được đồng bộ
    if (currentPin === dynamicPIN) {
        playBeep('success');
        lastActionSource = "Mã PIN (Trình duyệt Web)";
        openDoor();
        clearPin();
        if (btnSubmit) btnSubmit.disabled = false;
    } else {
        playBeep('error');
        if (dotContainer) dotContainer.classList.add('shake');
        if (doorFrame) doorFrame.classList.add('shake-door');
        
        document.querySelectorAll('.dot-indicator.filled').forEach(d => { 
            d.style.background = "var(--danger)"; 
            d.style.borderColor = "var(--danger)"; 
        });

        if (feedback) {
            feedback.style.display = "block"; 
            feedback.style.background = "#fee2e2";
            feedback.style.color = "#991b1b"; 
            feedback.style.border = "1px solid #fca5a5";
            feedback.textContent = "✗ Sai mật khẩu. Bị từ chối!";
        }
        
        addLog("⚠ Nhập sai mã PIN từ giao diện Web", "err");
        saveHistoryEvent("DENIED", "PIN_WEB", "Nhập sai mã PIN trên trình duyệt");
        
        // Báo lỗi lên ESP32 để gửi Telegram
        if (client && client.isConnected()) {
            const msg = new Paho.MQTT.Message("FAILED_WEB_PIN"); 
            msg.destinationName = topic_control; 
            client.send(msg);
        }

        setTimeout(() => {
            if (dotContainer) dotContainer.classList.remove('shake'); 
            if (doorFrame) doorFrame.classList.remove('shake-door');
            document.querySelectorAll('.dot-indicator').forEach(d => { 
                d.style.background = ""; 
                d.style.borderColor = ""; 
            });
            clearPin(); 
            if (feedback) feedback.style.display = "none";
            if (btnSubmit) btnSubmit.disabled = false;
        }, 1000);
    }
}

function triggerEmergencyOpen() { 
    playBeep('success'); 
    lastActionSource = "Nút Mở Khẩn Cấp (Web)"; 
    openDoor(); 
}

document.addEventListener('keydown', (e) => {
    const btnSubmit = document.getElementById("btn-submit-pin");
    if (btnSubmit && !btnSubmit.disabled) {
        if (e.key >= '0' && e.key <= '9') pressKey(e.key);
        else if (e.key === 'Backspace') { currentPin = currentPin.slice(0, -1); updateDots(); }
        else if (e.key === 'Enter') submitPin();
        else if (e.key === 'Escape') clearPin();
    }
});

document.addEventListener('keydown', (e) => {
    const btnSubmit = document.getElementById("btn-submit-pin");
    if (btnSubmit && !btnSubmit.disabled) {
        if (e.key >= '0' && e.key <= '9') pressKey(e.key);
        else if (e.key === 'Backspace') { currentPin = currentPin.slice(0, -1); updateDots(); }
        else if (e.key === 'Enter') submitPin();
        else if (e.key === 'Escape') clearPin();
    }
});

// ============================================================
//  MODULE LỊCH SỬ — ghi sự kiện vào Firestore
// ============================================================
async function saveHistoryEvent(status, method, note) {
    try {
        const user = auth.currentUser;
        await db.collection("door_history").add({
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
            status:    status,   // "OPEN" | "CLOSED" | "DENIED"
            method:    method,   // "PIN_WEB" | "PIN_KEYPAD" | "RFID" | "EMERGENCY" | "SYSTEM"
            note:      note || "",
            uid:       user ? user.uid : "anonymous",
            user:      user ? (user.displayName || user.email) : "Hệ thống",
        });
    } catch(e) {
        console.warn("Lỗi ghi lịch sử Firestore:", e);
    }
}

// --- MQTT ---
const MQTT_HOST = "a28638f7dcdd41588044085249a56225.s1.eu.hivemq.cloud";
const MQTT_USER = "admin_door"; const MQTT_PASS = "Phuong1104!";
const topic_control = "door/control"; const topic_status  = "door/status";
const PORTS_TO_TRY = [8884, 443]; let portIndex = 0; let client = null;

function createClient(port) {
    const clientId = "WebClient-" + Math.random().toString(16).substr(2, 8);
    const c = new Paho.MQTT.Client(MQTT_HOST, port, "/mqtt", clientId);
    c.onConnectionLost = onConnectionLost; c.onMessageArrived = onMessageArrived;
    return c;
}

function tryConnect() {
    if (portIndex >= PORTS_TO_TRY.length) {
        addLog("❌ Lỗi: Thử toàn bộ cổng mạng thất bại.", "err"); setMqttStatus(false); return;
    }
    const port = PORTS_TO_TRY[portIndex]; client = createClient(port);
    addLog("Đang kết nối tới cổng " + port + "...", "info");
    const options = {
        useSSL: true, userName: MQTT_USER, password: MQTT_PASS,
        onSuccess: onConnect, onFailure: onFailure, keepAliveInterval: 30, timeout: 10
    };
    console.log("TRY MQTT:", MQTT_HOST, port);
    try { client.connect(options); } catch(e) { addLog("Ngoại lệ mạng: " + e.message, "err"); }
}

tryConnect();

function onConnect() {
    console.log("MQTT CONNECTED");
    setMqttStatus(true);
    client.subscribe(topic_status);
    client.subscribe(topic_config_result);
    addLog("✅ Broker kết nối thành công", "ok");

    // Thay thế 2 dòng cũ bằng đoạn check an toàn này:
    const btnOpen = document.getElementById("btn-open");
    const btnSubmit = document.getElementById("btn-submit-pin");
    if (btnOpen) btnOpen.disabled = false;
    if (btnSubmit) btnSubmit.disabled = false;
}

// ... (hàm onFailure giữ nguyên)

function onConnectionLost(resp) {
    setMqttStatus(false);
    
    // Thay thế 2 dòng cũ bằng đoạn check an toàn này:
    const btnOpen = document.getElementById("btn-open");
    const btnSubmit = document.getElementById("btn-submit-pin");
    if (btnOpen) btnOpen.disabled = true; 
    if (btnSubmit) btnSubmit.disabled = true;
}
function onFailure(resp) {

    console.error("MQTT FAIL:", resp);

    addLog(
        "MQTT lỗi: " +
        JSON.stringify(resp),
        "err"
    );

    portIndex++;

    setTimeout(tryConnect, 1500);
}
function onConnectionLost(resp) {
    setMqttStatus(false);
    document.getElementById("btn-open").disabled = true; document.getElementById("btn-submit-pin").disabled = true;
}

function onMessageArrived(message) {

    console.log("MQTT MESSAGE:", message.payloadString);

    // ===== ADMIN MQTT =====
    if (message.destinationName === topic_config_result) {
        handleConfigResult(message.payloadString);
        return;
    }

    const payload = message.payloadString;

    const dotDoor = document.getElementById("dot-door");
    const doorLabel = document.getElementById("door-status");
    const doorFrame = document.getElementById("door-hardware-frame");

    if (payload.startsWith("DOOR_OPENED_")) {
        // Gắn thêm if để tránh lỗi nếu không có cửa trên giao diện
        if (doorFrame) doorFrame.classList.add("is-open");
        if (dotDoor) dotDoor.className = "dot open";
        if (doorLabel) doorLabel.textContent = "Cửa Đang Mở 🔓";

        // Phân tích phương thức mở cửa và in ra Log...
        // (Phần dưới giữ nguyên như cũ)

        // Phân tích phương thức mở cửa và in ra Log
        let source = payload.replace("DOOR_OPENED_", "");
        if (source === "KEYPAD") {
            addLog("Mở cửa thành công bằng Bàn phím cứng", "ok");
            saveHistoryEvent("OPEN", "PIN_KEYPAD", "Mở bằng bàn phím phần cứng");
        } 
        else if (source === "RFID") {
            addLog("Mở cửa thành công bằng Thẻ từ", "ok");
            saveHistoryEvent("OPEN", "RFID", "Mở bằng thẻ từ RFID");
        } 
        else if (source === "WEB") {
            addLog("Cửa được mở từ xa qua Web", "ok");
            // WEB được ghi từ openDoor() để biết PIN hay Emergency
        }
    }
    else if (payload.startsWith("ACCESS_DENIED_")) {
        // Xử lý cảnh báo khi có người cố tình nhập sai trên phần cứng
        let source = payload.replace("ACCESS_DENIED_", "");
        if (source === "KEYPAD") {
            addLog("⚠ Cảnh báo: Nhập sai mật khẩu trên bàn phím cứng!", "err");
            saveHistoryEvent("DENIED", "PIN_KEYPAD", "Sai mật khẩu trên bàn phím phần cứng");
        } 
        else if (source === "RFID") {
            addLog("⚠ Cảnh báo: Phát hiện thẻ từ không hợp lệ!", "err");
            saveHistoryEvent("DENIED", "RFID", "Thẻ từ không hợp lệ");
        }
    }
    else if (payload === "DOOR_CLOSED") {
        doorFrame.classList.remove("is-open");
        dotDoor.className = "dot closed";
        doorLabel.textContent = "Cửa Đã Đóng 🔒";
        saveHistoryEvent("CLOSED", "SYSTEM", "NHẬN LỆNH TỪ APP");
    }
}

function openDoor() {
    if (!client.isConnected()) return;
    let command = "OPEN";
    if (lastActionSource === "Nút Mở Khẩn Cấp (Web)") {
        command = "OPEN_WEB_BTN";
        saveHistoryEvent("OPEN", "EMERGENCY", "Nút mở khẩn cấp trên Web");
    }
    if (lastActionSource === "Mã PIN (Trình duyệt Web)") {
        command = "OPEN_WEB_PIN";
        saveHistoryEvent("OPEN", "PIN_WEB", "Mở bằng mã PIN trên trình duyệt");
    }
    const msg = new Paho.MQTT.Message(command); msg.destinationName = topic_control; client.send(msg);
    addLog("→ Truyền lệnh tới broker: [" + command + "]", "warn");
}

function setMqttStatus(connected) {
    const dot = document.getElementById("dot-mqtt"); 
    const label = document.getElementById("mqtt-status");
    
    // Thêm dòng này: Nếu không có thẻ trạng thái (đang ở trang admin) thì bỏ qua
    if (!dot || !label) return; 

    if (connected) { 
        dot.className = "dot connected"; 
        label.textContent = "Đã kết nối an toàn ✓"; 
        label.style.color = "var(--accent-green)"; 
    } else { 
        dot.className = "dot error"; 
        label.textContent = "Mất kết nối"; 
        label.style.color = "var(--accent-red)"; 
    }
}

function addLog(text, type) {
    const box = document.getElementById("log-box");
    
    // Thêm dòng này: Nếu không tìm thấy log-box (ví dụ đang ở trang admin), thì thoát hàm luôn
    if (!box) return; 

    const ts  = new Date().toTimeString().substr(0, 8);
    const line = document.createElement("div");
    line.className = "log-line" + (type ? " " + type : "");
    line.textContent = "[" + ts + "] " + text;
    if (box.children.length >= 12) box.removeChild(box.firstChild);
    box.appendChild(line); box.scrollTop = box.scrollHeight;
}

// ============================================================
//  ADMIN PANEL - QUAN LY MAT KHAU & THE TU QUA MQTT
// ============================================================
const topic_admin         = "door/admin";
const topic_config_result = "door/config/result";

// Bien dem nguoc SCAN_CARD
let scanInterval = null;

function handleConfigResult(raw) {
    try {
        const data = JSON.parse(raw);
        if (data.ok) {
            showAdminResult(data.ok, 'ok');
            addLog("Admin: " + data.ok, "ok");
            if (data.uid) stopScanCountdown(true);
            setTimeout(adminGetConfigSilent, 800);
        } else if (data.err) {
            showAdminResult(data.err, 'err');
            addLog("Admin loi: " + data.err, "err");
            if (scanInterval) stopScanCountdown(false);
        }

        // ---> THÊM ĐOẠN ĐỒNG BỘ MẬT KHẨU TỪ ESP32 <---
        if (data.pass) {
            dynamicPIN = data.pass; 
        }
        // ----------------------------------------------

        if (data.chat_id !== undefined) {
            const chatLabel = document.getElementById('current-chat-id');
            if(chatLabel) {
                chatLabel.textContent = data.chat_id ? "Chat ID hiện tại: " + data.chat_id : "Chat ID hiện tại: Chưa cài đặt";
            }
        }

        if (data.cards !== undefined) {
            renderCardList(data.cards, data.pass);
        }
    } catch(e) {
        showAdminResult("Phản hồi: " + raw, 'info');
    }
}

// ---- Lay admin PIN hien tai ----
function getAdminPin() {
    const pin = document.getElementById('admin-pin-input').value.trim();
    if (!pin) { showAdminResult("Vui long nhap Admin PIN truoc!", 'err'); return null; }
    return pin;
}

// ---- GUI LENH MQTT ADMIN ----
function sendAdminCmd(cmdStr) {
    if (!client || !client.isConnected()) {
        showAdminResult("Chua ket noi MQTT!", 'err'); return false;
    }
    const msg = new Paho.MQTT.Message(cmdStr);
    msg.destinationName = topic_admin;
    client.send(msg);
    addLog("Admin -> [" + cmdStr.replace(/\|.*\|/, '|****|') + "]", "warn");
    return true;
}

// ---- DOI MAT KHAU KEYPAD ----
function adminSetPass() {
    const pin = getAdminPin(); if (!pin) return;
    const newPass = document.getElementById('new-pass-input').value.trim();
    if (!newPass || newPass.length < 4) { showAdminResult("Mat khau phai co it nhat 4 chu so!", 'err'); return; }
    if (!/^\d+$/.test(newPass)) { showAdminResult("Mat khau chi duoc chua chu so!", 'err'); return; }
    sendAdminCmd(pin + "|SET_PASS|" + newPass);
    document.getElementById('new-pass-input').value = '';
}

// ---- DOI ADMIN PIN ----
function adminSetAdminPin() {
    const pin = getAdminPin(); if (!pin) return;
    const newPin = document.getElementById('new-admin-pin-input').value.trim();
    if (!newPin || newPin.length < 4) { showAdminResult("Admin PIN phai co it nhat 4 ky tu!", 'err'); return; }
    if (confirm("Ban chac chan muon doi Admin PIN khong?")) {
        sendAdminCmd(pin + "|SET_ADMIN|" + newPin);
        document.getElementById('new-admin-pin-input').value = '';
        document.getElementById('admin-pin-input').value = '';
    }
}
function adminSetChatID() {
    const pin = getAdminPin(); if (!pin) return;
    const newChatID = document.getElementById('new-chat-id-input').value.trim();
    if (!newChatID) { 
        showAdminResult("Vui lòng nhập Chat ID!", 'err'); 
        return; 
    }
    // Gửi lệnh: ADMIN_PIN|SET_CHAT|CHAT_ID
    sendAdminCmd(pin + "|SET_CHAT|" + newChatID);
    document.getElementById('new-chat-id-input').value = '';
}

// ---- RESET VE MAC DINH ----
function adminResetAll() {
    const pin = getAdminPin(); if (!pin) return;
    if (confirm("CANH BAO: Thao tac nay se xoa toan bo the va mat khau ve mac dinh. Tiep tuc?")) {
        sendAdminCmd(pin + "|RESET_ALL");
    }
}

// ---- XEM CAU HINH (co hien thi) ----
function adminGetConfig() {
    const pin = getAdminPin(); if (!pin) return;
    sendAdminCmd(pin + "|GET_CONFIG");
}

// ---- XEM CAU HINH (im lang, sau khi thay doi) ----
function adminGetConfigSilent() {
    const pin = document.getElementById('admin-pin-input').value.trim();
    if (!pin || !client || !client.isConnected()) return;
    const msg = new Paho.MQTT.Message(pin + "|GET_CONFIG");
    msg.destinationName = topic_admin;
    client.send(msg);
}

// ---- THEM THE THU CONG ----
function adminAddCard() {
    const pin = getAdminPin(); if (!pin) return;
    const uid = document.getElementById('add-card-uid').value.trim().toUpperCase();
    if (!uid || uid.length < 5) { showAdminResult("UID the khong hop le!", 'err'); return; }
    sendAdminCmd(pin + "|ADD_CARD|" + uid);
    document.getElementById('add-card-uid').value = '';
}

// ---- QUET THE TU DONG ----
function adminScanCard() {
    const pin = getAdminPin(); if (!pin) return;
    if (sendAdminCmd(pin + "|SCAN_CARD")) {
        startScanCountdown();
    }
}

function startScanCountdown() {
    let remaining = 10;
    const countdown = document.getElementById('scan-countdown');
    const timerEl   = document.getElementById('scan-timer');
    const fillEl    = document.getElementById('scan-fill');
    const btnScan   = document.getElementById('btn-scan-card');

    countdown.style.display = 'flex';
    btnScan.disabled = true;
    btnScan.textContent = 'Dang cho quet...';
    fillEl.style.width = '100%';
    timerEl.textContent = remaining;

    scanInterval = setInterval(() => {
        remaining--;
        timerEl.textContent = remaining;
        fillEl.style.width = (remaining * 10) + '%';
        if (remaining <= 0) stopScanCountdown(false);
    }, 1000);
}

function stopScanCountdown(success) {
    if (scanInterval) { clearInterval(scanInterval); scanInterval = null; }
    const countdown = document.getElementById('scan-countdown');
    const btnScan   = document.getElementById('btn-scan-card');
    if (countdown) countdown.style.display = 'none';
    if (btnScan) { btnScan.disabled = false; btnScan.textContent = 'Bat Dau Quet The'; }
}

// ---- XOA THE ----
function adminDeleteCard(uid) {
    const pin = document.getElementById('admin-pin-input').value.trim();
    if (!pin) { showAdminResult("Vui long nhap Admin PIN truoc!", 'err'); return; }
    if (confirm("Xoa the " + uid + "?")) {
        sendAdminCmd(pin + "|DEL_CARD|" + uid);
    }
}

// ---- RENDER DANH SACH THE ----
function renderCardList(cards, pass) {
    const list = document.getElementById('card-list');
    list.innerHTML = '';

    // Hien mat khau hien tai (che bot)
    if (pass) {
        const passInfo = document.createElement('div');
        passInfo.style.cssText = 'font-family:monospace;font-size:11px;color:var(--dim,#4a6a8a);margin-bottom:8px;padding:6px 10px;background:rgba(0,0,0,0.2);border-radius:5px;';
        passInfo.textContent = 'Mat khau hien tai: ' + pass[0] + '*'.repeat(pass.length - 1);
        list.appendChild(passInfo);
    }

    if (!cards || cards.length === 0) {
        list.innerHTML += '<div class="card-list-empty">Chua co the nao duoc dang ky</div>';
        return;
    }

    cards.forEach((uid, idx) => {
        const item = document.createElement('div');
        item.className = 'card-item';
        item.innerHTML =
            '<span><span class="card-idx">#' + (idx+1) + '</span><span class="card-uid">' + uid + '</span></span>' +
            '<button class="btn-del-card" onclick="adminDeleteCard(\'' + uid + '\')">Xoa</button>';
        list.appendChild(item);
    });
}

// ---- HIEN KET QUA ----
function showAdminResult(text, type) {
    const el = document.getElementById('admin-result');
    el.className = 'admin-result ' + type;
    el.textContent = text;
    el.style.display = 'block';
    setTimeout(() => { el.style.display = 'none'; }, 5000);
}

// ---- HIEN PANEL ADMIN KHI LA ADMIN ----
//const _origApplyPermissions = applyPermissions;
//function applyPermissions(role) {
    //_origApplyPermissions(role);
    //if (role === 'admin') {
       // document.getElementById('admin-panel').style.display = 'block';
    //}
//}