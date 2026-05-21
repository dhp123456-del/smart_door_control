// ============================================================
//  LOGIC TRANG ĐĂNG NHẬP / ĐĂNG KÝ
// ============================================================

let isRegistering = false;

// Nếu đã đăng nhập → chuyển thẳng vào trang bảng điều khiển
auth.onAuthStateChanged(user => {
    if (user && !isRegistering) window.location.href = "index.html";
});

function switchTab(tab) {
    ['login','register','forgot'].forEach(t => {
        document.getElementById('tab-' + t).classList.toggle('active', t === tab);
        document.getElementById('sec-'  + t).classList.toggle('active', t === tab);
    });
    if (tab === 'forgot') resetForgotSteps();
}

async function doLogin() {
    const email = document.getElementById('login-email').value.trim();
    const pass  = document.getElementById('login-pass').value;
    const msg   = document.getElementById('login-msg');
    const btn   = document.getElementById('btn-login');

    if (!email || !pass) { showMsg(msg, 'err', 'Vui lòng nhập đầy đủ email và mật khẩu.'); return; }

    setLoading(btn, true, 'ĐĂNG NHẬP');
    try {
        await auth.signInWithEmailAndPassword(email, pass);
        showMsg(msg, 'ok', 'Đăng nhập thành công! Đang chuyển trang...');
        setTimeout(() => window.location.href = "index.html", 800);
    } catch(e) {
        showMsg(msg, 'err', translateError(e.code));
        setLoading(btn, false, 'ĐĂNG NHẬP');
    }
}

// Bắt sự kiện phím Enter
const loginPassInput = document.getElementById('login-pass');
if(loginPassInput) {
    loginPassInput.addEventListener('keydown', e => { if(e.key === 'Enter') doLogin(); });
}

async function doRegister() {
    const name    = document.getElementById('reg-name').value.trim();
    const email   = document.getElementById('reg-email').value.trim();
    let role      = document.getElementById('reg-role').value; 
    const pass    = document.getElementById('reg-pass').value;
    
    // Chặn tuyệt đối hành vi dùng F12 ép quyền admin từ giao diện
    if (role === 'admin') {
        role = 'user';
    }
    const qKey    = document.getElementById('reg-question').value;
    const answer  = document.getElementById('reg-answer').value.trim().toLowerCase();
    const msg     = document.getElementById('register-msg');
    const btn     = document.getElementById('btn-register');

    if (!name || !email || !pass || !qKey || !answer) {
        showMsg(msg, 'err', 'Vui lòng điền đầy đủ tất cả các trường.'); return;
    }
    if (pass.length < 6) { showMsg(msg, 'err', 'Mật khẩu phải có ít nhất 6 ký tự.'); return; }

    setLoading(btn, true, 'TẠO TÀI KHOẢN');
    isRegistering = true;

    try {
        const cred = await auth.createUserWithEmailAndPassword(email, pass);
        await cred.user.updateProfile({ displayName: name });

        await db.collection('users').doc(cred.user.uid).set({
            name:     name,
            email:    email,
            role:     role,     // <-- Dòng mới: Lưu vai trò lên Firebase
            question: qKey,
            answer:   answer,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        

        isRegistering = false;
        showMsg(msg, 'ok', 'Tạo tài khoản thành công! Đang đăng nhập...');
        setTimeout(() => window.location.href = "index.html", 1000);
    } catch(e) {
        isRegistering = false;
        showMsg(msg, 'err', translateError(e.code));
        setLoading(btn, false, 'TẠO TÀI KHOẢN');
    }
}

// Logic Quên Mật Khẩu
let forgotUID = null, forgotEmail = null;
const QUESTION_LABELS = {
    pet: 'Tên thú cưng đầu tiên của bạn?', school: 'Trường tiểu học bạn từng học?',
    mother: 'Họ tên khai sinh của mẹ bạn?', city: 'Thành phố bạn sinh ra?', friend: 'Tên người bạn thân nhất thời thơ ấu?'
};

function resetForgotSteps() {
    document.getElementById('forgot-step1').style.display = 'block';
    document.getElementById('forgot-step2').style.display = 'none';
    document.getElementById('forgot-step3').style.display = 'none';
    ['forgot-msg1','forgot-msg2','forgot-msg3'].forEach(id => {
        const el = document.getElementById(id);
        if(el) { el.className = 'msg'; el.textContent = ''; }
    });
    document.getElementById('forgot-email').value  = '';
    document.getElementById('forgot-answer').value = '';
    forgotUID = null; forgotEmail = null;
}

async function doForgotStep1() {
    const email = document.getElementById('forgot-email').value.trim();
    const msg   = document.getElementById('forgot-msg1');
    const btn   = document.getElementById('btn-forgot1');
    if (!email) { showMsg(msg, 'err', 'Vui lòng nhập email.'); return; }
    setLoading(btn, true, 'TÌM TÀI KHOẢN');
    try {
        const snap = await db.collection('users').where('email','==', email).limit(1).get();
        if (snap.empty) {
            showMsg(msg, 'err', 'Không tìm thấy tài khoản với email này.');
            setLoading(btn, false, 'TÌM TÀI KHOẢN'); return;
        }
        const docData = snap.docs[0].data();
        forgotUID   = snap.docs[0].id; forgotEmail = email;
        document.getElementById('forgot-question-label').textContent = QUESTION_LABELS[docData.question] || 'Câu hỏi bảo mật';
        document.getElementById('forgot-step1').style.display = 'none';
        document.getElementById('forgot-step2').style.display = 'block';
    } catch(e) { showMsg(msg, 'err', 'Lỗi: ' + e.message); setLoading(btn, false, 'TÌM TÀI KHOẢN'); }
}

async function doForgotStep2() {
    const answer = document.getElementById('forgot-answer').value.trim().toLowerCase();
    const msg    = document.getElementById('forgot-msg2');
    const btn    = document.getElementById('btn-forgot2');
    if (!answer) { showMsg(msg, 'err', 'Vui lòng nhập câu trả lời.'); return; }
    setLoading(btn, true, 'XÁC MINH');
    try {
        const snap = await db.collection('users').doc(forgotUID).get();
        if (answer !== snap.data().answer) {
            showMsg(msg, 'err', 'Câu trả lời không đúng. Thử lại.');
            setLoading(btn, false, 'XÁC MINH'); return;
        }
        document.getElementById('forgot-step2').style.display = 'none';
        document.getElementById('forgot-step3').style.display = 'block';
    } catch(e) { showMsg(msg, 'err', 'Lỗi: ' + e.message); setLoading(btn, false, 'XÁC MINH'); }
}

async function doForgotStep3() {
    const newPass     = document.getElementById('forgot-newpass').value;
    const confirmPass = document.getElementById('forgot-confirmpass').value;
    const msg         = document.getElementById('forgot-msg3');
    const btn         = document.getElementById('btn-forgot3');
    if (!newPass || !confirmPass) { showMsg(msg, 'err', 'Vui lòng nhập đủ mật khẩu mới.'); return; }
    if (newPass !== confirmPass)  { showMsg(msg, 'err', 'Hai mật khẩu không khớp.'); return; }
    if (newPass.length < 6)       { showMsg(msg, 'err', 'Mật khẩu phải có ít nhất 6 ký tự.'); return; }
    setLoading(btn, true, 'CẬP NHẬT');
    try {
        await auth.sendPasswordResetEmail(forgotEmail);
        showMsg(msg, 'ok', '✅ Đã gửi email đặt lại mật khẩu tới ' + forgotEmail + '. Vui lòng kiểm tra hộp thư.');
        setLoading(btn, false, 'CẬP NHẬT');
    } catch(e) { showMsg(msg, 'err', 'Lỗi: ' + e.message); setLoading(btn, false, 'CẬP NHẬT'); }
}

// Helpers
function showMsg(el, type, text) { el.className = 'msg ' + type; el.textContent = text; }
function setLoading(btn, loading, label) { btn.disabled = loading; btn.innerHTML = loading ? '<span class="spinner"></span>Đang xử lý...' : label; }
function checkStrength(val) {
    const fill = document.getElementById('strength-fill');
    let score = 0;
    if (val.length >= 6)  score++; if (val.length >= 10) score++;
    if (/[A-Z]/.test(val)) score++; if (/[0-9]/.test(val)) score++; if (/[^A-Za-z0-9]/.test(val)) score++;
    fill.style.width = ((score / 5) * 100) + '%';
    fill.style.background = score <= 1 ? '#ff4444' : score <= 3 ? '#ffaa00' : '#00ff88';
}
function translateError(code) {
    const map = {
        'auth/user-not-found': 'Không tìm thấy tài khoản với email này.',
        'auth/wrong-password': 'Mật khẩu không đúng.',
        'auth/invalid-email': 'Địa chỉ email không hợp lệ.',
        'auth/email-already-in-use': 'Email này đã được đăng ký.',
        'auth/invalid-credential': 'Email hoặc mật khẩu không đúng.'
    };
    return map[code] || 'Lỗi: ' + code;
}