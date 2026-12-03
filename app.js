(() => {
    'use strict';

    const STORAGE_KEY = 'progress_tracker_tasks_v1';
    const SUPABASE_CFG_KEY = 'progress_tracker_supabase_cfg';
    const DEFAULT_SUPABASE_CONFIG = {
        url: 'https://yucofzgkwkvcdkuthudy.supabase.co',
        key: 'sb_publishable_E6Lwdayrn6aq8LcM9WHtPA_zR18lyOU'
    };
    const SETTINGS_KEY = 'progress_tracker_settings_v1';
    const ROLE_KEY = 'progress_tracker_role_v1';
    const MILESTONES = [25, 50, 75, 100];

    const PASSWORD_SALT = 'progress_tracker_salt_v1::';
    // SHA-256 ของ 'progress_tracker_salt_v1::1234' จะคำนวณอัตโนมัติใน init หากยังไม่มีค่า hash
    const DEFAULT_SETTINGS = {
        site_title: 'ระบบติดตามการดำเนินงาน',
        site_subtitle: 'Progress Tracker & Milestone Dashboard',
        logo_url: '',
        font_size: 20,
        theme_color: '#2563eb',
        allow_user_tick: false,
        admin_pin_hash: '',
        staff_users: [],
        homecoming_stats: {
            table_booked: 9,
            table_total: 174,
            table_free: 165,
            polo_total: 871,
            polo_online: 251,
            polo_pos: 620,
            round_total: 62,
            round_online: 57,
            round_pos: 5,
            cup_total: 78,
            cup_online: 46,
            cup_pos: 32,
            cup_rem: 906,
            coin_total: 104,
            coin_online: 65,
            coin_pos: 39,
            coin_rem: 895,
            source_url: 'https://homecoming.udontech.ac.th/'
        }
    };

    const DEMO_TASKS = [
        {
            id: 'demo-1',
            title: 'รวบรวมข้อมูลและสรุปรายงานประจำไตรมาส',
            description: 'รวบรวมตัวเลขจากทุกแผนก ตรวจสอบความถูกต้อง และจัดทำสไลด์สรุปผู้บริหาร',
            assignee: 'คุณสมชาย',
            category: 'รายงาน',
            progress: 100,
            due_date: '2026-11-30',
            extra_notes: [
                { id: 'n1', author: 'คุณสมชาย', text: 'ส่งไฟล์ฉบับสมบูรณ์ให้ฝ่ายบริหารเรียบร้อยแล้ว', created_at: '2026-11-24T10:15:00Z' }
            ],
            updated_at: '2026-11-24T10:15:00Z'
        },
        {
            id: 'demo-2',
            title: 'ปรับปรุงฐานข้อมูลลูกค้าจาก Google Sheets สู่ระบบใหม่',
            description: 'ย้ายรายชื่อลูกค้าและประวัติการติดต่อทั้งหมดให้รองรับการค้นหาที่รวดเร็ว',
            assignee: 'คุณนิดา',
            category: 'ฐานข้อมูล',
            progress: 75,
            due_date: '2026-12-05',
            extra_notes: [
                { id: 'n2', author: 'คุณนิดา', text: 'นำเข้าข้อมูลแล้ว 75% เหลือตรวจสอบข้อมูลซ้ำซ้อน', created_at: '2026-11-25T07:30:00Z' }
            ],
            updated_at: '2026-11-25T07:30:00Z'
        },
        {
            id: 'demo-3',
            title: 'ออกแบบหน้าจอ Dashboard ติดตามงาน',
            description: 'จัดทำหน้าภาพรวม % ความสำเร็จ รายการสำเร็จ และรายการที่กำลังดำเนินการ',
            assignee: 'คุณกิตติ',
            category: 'พัฒนาระบบ',
            progress: 50,
            due_date: '2026-12-10',
            extra_notes: [],
            updated_at: '2026-11-23T14:20:00Z'
        },
        {
            id: 'demo-4',
            title: 'จัดอบรมการใช้งานระบบให้ทีมปฏิบัติการ',
            description: 'เตรียมคู่มือการใช้งานและนัดหมายทีมงานเข้าอบรมออนไลน์',
            assignee: 'คุณนภา',
            category: 'อบรม',
            progress: 25,
            due_date: '2026-12-18',
            extra_notes: [],
            updated_at: '2026-11-22T09:00:00Z'
        },
        {
            id: 'demo-5',
            title: 'ตรวจสอบสิทธิ์การเข้าถึงข้อมูลประจำปี',
            description: 'ทบทวนสิทธิ์ผู้ใช้งานทั้งหมดในระบบและปรับปรุงให้เป็นปัจจุบัน',
            assignee: 'คุณสมชาย',
            category: 'ความปลอดภัย',
            progress: 100,
            due_date: '2026-11-20',
            extra_notes: [],
            updated_at: '2026-11-20T16:45:00Z'
        }
    ];

    function isAdminRoute() {
        const path = window.location.pathname.toLowerCase();
        const hash = window.location.hash.toLowerCase();
        const params = new URLSearchParams(window.location.search);
        return path.endsWith('/admin') || path.includes('/admin/') || hash.startsWith('#/admin') || hash === '#admin' || params.has('admin');
    }

    const state = {
        tasks: [],
        filter: 'all', // 'all' | 'completed' | 'incomplete'
        search: '',
        assignee: 'all',
        selectedTaskId: null,
        supabase: null,
        isOnline: false,
        role: 'user', // 'admin' | 'editor' | 'user'
        currentUserName: '',
        chartShowAll: false,
        settings: { ...DEFAULT_SETTINGS }
    };

    const el = {
        dbStatusBtn: document.getElementById('btn-db-status'),
        dbStatusText: document.getElementById('db-status-text'),
        overviewDonutFill: document.getElementById('overview-donut-fill'),
        overviewPercent: document.getElementById('overview-percent'),
        heroHeadline: document.getElementById('hero-headline'),
        heroSubtext: document.getElementById('hero-subtext'),
        infographicChart: document.getElementById('infographic-chart'),
        chartSubtitleText: document.getElementById('chart-subtitle-text'),
        btnToggleChartAll: document.getElementById('btn-toggle-chart-all'),
        kpiTotalCount: document.getElementById('kpi-total-count'),
        kpiDoneCount: document.getElementById('kpi-done-count'),
        kpiDoneRatio: document.getElementById('kpi-done-ratio'),
        kpiPendingCount: document.getElementById('kpi-pending-count'),
        kpiPendingRatio: document.getElementById('kpi-pending-ratio'),
        countAll: document.getElementById('count-all'),
        countCompleted: document.getElementById('count-completed'),
        countIncomplete: document.getElementById('count-incomplete'),
        searchInput: document.getElementById('search-input'),
        assigneeFilter: document.getElementById('assignee-filter'),
        taskTbody: document.getElementById('task-tbody'),
        emptyState: document.getElementById('empty-state'),
        detailBackdrop: document.getElementById('detail-backdrop'),
        detailDrawer: document.getElementById('detail-drawer'),
        detailCategoryBadge: document.getElementById('detail-category-badge'),
        detailTitle: document.getElementById('detail-title'),
        detailAssignee: document.getElementById('detail-assignee'),
        detailDueDate: document.getElementById('detail-due-date'),
        detailStatusPill: document.getElementById('detail-status-pill'),
        detailUpdatedAt: document.getElementById('detail-updated-at'),
        detailDescription: document.getElementById('detail-description'),
        detailStepper: document.getElementById('detail-stepper'),
        detailNotesCount: document.getElementById('detail-notes-count'),
        detailNotesList: document.getElementById('detail-notes-list'),
        formAddNote: document.getElementById('form-add-note'),
        noteInput: document.getElementById('note-input'),
        noteAuthor: document.getElementById('note-author'),
        taskModal: document.getElementById('task-modal'),
        taskModalTitle: document.getElementById('task-modal-title'),
        taskForm: document.getElementById('task-form'),
        taskIdInput: document.getElementById('task-id'),
        taskTitleInput: document.getElementById('task-title'),
        taskAssigneeInput: document.getElementById('task-assignee'),
        taskCategoryInput: document.getElementById('task-category'),
        taskProgressInput: document.getElementById('task-progress'),
        taskDueDateInput: document.getElementById('task-due-date'),
        taskDescriptionInput: document.getElementById('task-description'),
        dbModal: document.getElementById('db-modal'),
        dbForm: document.getElementById('db-form'),
        supabaseUrlInput: document.getElementById('supabase-url'),
        supabaseKeyInput: document.getElementById('supabase-key'),
        importModal: document.getElementById('import-modal'),
        sheetCsvUrlInput: document.getElementById('sheet-csv-url'),
        csvFileInput: document.getElementById('csv-file-input'),
        toastContainer: document.getElementById('toast-container'),
        brandLogoBox: document.getElementById('brand-logo-box'),
        brandDefaultSvg: document.getElementById('brand-default-svg'),
        brandLogoImg: document.getElementById('brand-logo-img'),
        brandTitleText: document.getElementById('brand-title-text'),
        brandSubtitleText: document.getElementById('brand-subtitle-text'),
        btnRoleSwitch: document.getElementById('btn-role-switch'),
        roleStatusText: document.getElementById('role-status-text'),
        adminModal: document.getElementById('admin-modal'),
        adminForm: document.getElementById('admin-form'),
        cfgTitle: document.getElementById('cfg-title'),
        cfgSubtitle: document.getElementById('cfg-subtitle'),
        cfgLogoUrl: document.getElementById('cfg-logo-url'),
        cfgLogoFile: document.getElementById('cfg-logo-file'),
        cfgLogoPreview: document.getElementById('cfg-logo-preview'),
        cfgLogoPlaceholder: document.getElementById('cfg-logo-placeholder'),
        cfgFontSize: document.getElementById('cfg-font-size'),
        cfgThemeColor: document.getElementById('cfg-theme-color'),
        cfgAdminPin: document.getElementById('cfg-admin-pin'),
        cfgAllowUserTick: document.getElementById('cfg-allow-user-tick'),
        pinModal: document.getElementById('pin-modal'),
        pinForm: document.getElementById('pin-form'),
        pinUsername: document.getElementById('pin-username'),
        pinInput: document.getElementById('pin-input'),
        staffName: document.getElementById('staff-name'),
        staffUsername: document.getElementById('staff-username'),
        staffPin: document.getElementById('staff-pin'),
        staffRole: document.getElementById('staff-role'),
        staffList: document.getElementById('staff-list'),
        hcTableBooked: document.getElementById('hc-table-booked'),
        hcTableTotal: document.getElementById('hc-table-total'),
        hcTableFree: document.getElementById('hc-table-free'),
        hcTableBar: document.getElementById('hc-table-bar'),
        hcShirtTotal: document.getElementById('hc-shirt-total'),
        hcPoloTotal: document.getElementById('hc-polo-total'),
        hcPoloOnline: document.getElementById('hc-polo-online'),
        hcPoloPos: document.getElementById('hc-polo-pos'),
        hcRoundTotal: document.getElementById('hc-round-total'),
        hcRoundOnline: document.getElementById('hc-round-online'),
        hcRoundPos: document.getElementById('hc-round-pos'),
        hcCupTotal: document.getElementById('hc-cup-total'),
        hcCupOnline: document.getElementById('hc-cup-online'),
        hcCupPos: document.getElementById('hc-cup-pos'),
        hcCupRem: document.getElementById('hc-cup-rem'),
        hcCoinTotal: document.getElementById('hc-coin-total'),
        hcCoinOnline: document.getElementById('hc-coin-online'),
        hcCoinPos: document.getElementById('hc-coin-pos'),
        hcCoinRem: document.getElementById('hc-coin-rem'),
        hcUpdatedAt: document.getElementById('hc-updated-at'),
        hcLinkSource: document.getElementById('hc-link-source'),
        btnRefreshHc: document.getElementById('btn-refresh-hc'),
        cfgHcBooked: document.getElementById('cfg-hc-booked'),
        cfgHcTotal: document.getElementById('cfg-hc-total'),
        cfgHcPolo: document.getElementById('cfg-hc-polo'),
        cfgHcRound: document.getElementById('cfg-hc-round'),
        cfgHcUrl: document.getElementById('cfg-hc-url')
    };

    // --- Password Hashing (SHA-256 + Salt, works on HTTPS, localhost, and file://) ---
    function sha256Fallback(ascii) {
        const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
        const maxWord = Math.pow(2, 32);
        let result = '';
        const words = [];
        const asciiBitLength = ascii.length * 8;
        let hash = sha256Fallback.h || [];
        const k = sha256Fallback.k || [];
        let primeCounter = k.length;
        const isComposite = {};
        for (let candidate = 2; primeCounter < 64; candidate++) {
            if (!isComposite[candidate]) {
                for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
                hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
                k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
            }
        }
        sha256Fallback.h = hash;
        sha256Fallback.k = k;
        hash = hash.slice(0, 8);
        ascii += '\x80';
        while ((ascii.length % 64) - 56) ascii += '\x00';
        for (let i = 0; i < ascii.length; i++) {
            const j = ascii.charCodeAt(i);
            words[i >> 2] |= j << (((3 - i) % 4) * 8);
        }
        words[words.length] = (asciiBitLength / maxWord) | 0;
        words[words.length] = asciiBitLength;
        for (let j = 0; j < words.length;) {
            const w = words.slice(j, (j += 16));
            const oldHash = hash.slice(0);
            for (let i = 0; i < 64; i++) {
                const w15 = w[i - 15];
                const w2 = w[i - 2];
                const a = hash[0];
                const e = hash[4];
                const temp1 =
                    hash[7] +
                    (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
                    ((e & hash[5]) ^ (~e & hash[6])) +
                    k[i] +
                    (w[i] = i < 16
                        ? w[i]
                        : (w[i - 16] +
                            (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                            w[i - 7] +
                            (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0);
                const temp2 =
                    (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
                    ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
                hash = [(temp1 + temp2) | 0].concat(hash);
                hash[4] = (hash[4] + temp1) | 0;
                hash.pop();
            }
            for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
        }
        for (let i = 0; i < 8; i++) {
            for (let j = 3; j + 1; j--) {
                const b = (hash[i] >> (j * 8)) & 255;
                result += (b < 16 ? '0' : '') + b.toString(16);
            }
        }
        return result;
    }

    async function hashPassword(plain) {
        const text = PASSWORD_SALT + String(plain || '');
        if (window.crypto && window.crypto.subtle && window.TextEncoder) {
            try {
                const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
                return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
            } catch {
                // Fallback for non-secure contexts (e.g. file://)
            }
        }
        const utf8 = unescape(encodeURIComponent(text));
        return sha256Fallback(utf8);
    }

    function canEditProgress() {
        return state.role === 'admin' || state.role === 'editor' || Boolean(state.settings.allow_user_tick);
    }

    function getProgressTone(pct) {
        if (pct >= 100) return 'done';   // เขียว: 100%
        if (pct >= 50) return 'mid';     // ฟ้า: >= 50%
        return 'low';                    // ส้ม: < 50% (0%, 25%)
    }

    function hexToRgb(hex) {
        const clean = String(hex || '#2563eb').replace('#', '');
        const full = clean.length === 3
            ? clean.split('').map(c => c + c).join('')
            : clean.padEnd(6, '0').slice(0, 6);
        const num = parseInt(full, 16);
        return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
    }

    function applyThemeColor(hex) {
        const { r, g, b } = hexToRgb(hex);
        const darken = (v) => Math.max(0, Math.round(v * 0.84));
        const root = document.documentElement;
        root.style.setProperty('--primary', hex);
        root.style.setProperty('--primary-hover', `rgb(${darken(r)}, ${darken(g)}, ${darken(b)})`);
        root.style.setProperty('--primary-soft', `rgba(${r}, ${g}, ${b}, 0.1)`);
    }

    function loadLocalSettings() {
        try {
            const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
            return raw ? { ...DEFAULT_SETTINGS, ...raw } : { ...DEFAULT_SETTINGS };
        } catch {
            return { ...DEFAULT_SETTINGS };
        }
    }

    function applySettings() {
        const s = state.settings;
        el.brandTitleText.textContent = s.site_title || DEFAULT_SETTINGS.site_title;
        el.brandSubtitleText.textContent = s.site_subtitle || DEFAULT_SETTINGS.site_subtitle;
        document.title = `${el.brandTitleText.textContent} | Progress Tracker`;

        document.documentElement.style.setProperty('--title-font-size', `${Number(s.font_size) || 20}px`);
        applyThemeColor(s.theme_color || DEFAULT_SETTINGS.theme_color);

        if (s.logo_url) {
            el.brandLogoImg.src = s.logo_url;
            el.brandLogoImg.classList.remove('hidden');
            el.brandDefaultSvg.classList.add('hidden');
            el.brandLogoBox.classList.add('has-logo');
        } else {
            el.brandLogoImg.removeAttribute('src');
            el.brandLogoImg.classList.add('hidden');
            el.brandDefaultSvg.classList.remove('hidden');
            el.brandLogoBox.classList.remove('has-logo');
        }

        applyRoleUI();
        renderHomecomingStats();
    }

    function renderHomecomingStats(liveData = null) {
        const hc = liveData || { ...DEFAULT_SETTINGS.homecoming_stats, ...(state.settings.homecoming_stats || {}) };
        const booked = Number(hc.table_booked) || 0;
        const total = Math.max(1, Number(hc.table_total) || 174);
        const free = hc.table_free != null ? Number(hc.table_free) : Math.max(0, total - booked);
        const pct = Math.min(100, Math.round((booked / total) * 100));

        const poloTotal = Number(hc.polo_total ?? hc.shirt_polo ?? 0);
        const poloOnline = Number(hc.polo_online ?? 0);
        const poloPos = Number(hc.polo_pos ?? hc.shirt_polo ?? 0);

        const roundTotal = Number(hc.round_total ?? hc.shirt_round ?? 0);
        const roundOnline = Number(hc.round_online ?? 0);
        const roundPos = Number(hc.round_pos ?? hc.shirt_round ?? 0);

        const cupTotal = Number(hc.cup_total ?? 0);
        const cupOnline = Number(hc.cup_online ?? 0);
        const cupPos = Number(hc.cup_pos ?? 0);
        const cupRem = Number(hc.cup_rem ?? 0);

        const coinTotal = Number(hc.coin_total ?? 0);
        const coinOnline = Number(hc.coin_online ?? 0);
        const coinPos = Number(hc.coin_pos ?? 0);
        const coinRem = Number(hc.coin_rem ?? 0);

        const url = hc.source_url || 'https://homecoming.udontech.ac.th/';

        const setTxt = (node, val) => { if (node) node.textContent = Number(val).toLocaleString('th-TH'); };

        setTxt(el.hcTableBooked, booked);
        setTxt(el.hcTableTotal, total);
        setTxt(el.hcTableFree, free);
        if (el.hcTableBar) {
            el.hcTableBar.style.width = `${pct}%`;
            el.hcTableBar.className = `progress-fill ${getProgressTone(pct)}`;
        }

        setTxt(el.hcShirtTotal, poloTotal + roundTotal);
        setTxt(el.hcPoloTotal, poloTotal);
        setTxt(el.hcPoloOnline, poloOnline);
        setTxt(el.hcPoloPos, poloPos);
        setTxt(el.hcRoundTotal, roundTotal);
        setTxt(el.hcRoundOnline, roundOnline);
        setTxt(el.hcRoundPos, roundPos);

        setTxt(el.hcCupTotal, cupTotal);
        setTxt(el.hcCupOnline, cupOnline);
        setTxt(el.hcCupPos, cupPos);
        setTxt(el.hcCupRem, cupRem);

        setTxt(el.hcCoinTotal, coinTotal);
        setTxt(el.hcCoinOnline, coinOnline);
        setTxt(el.hcCoinPos, coinPos);
        setTxt(el.hcCoinRem, coinRem);

        if (el.hcLinkSource) el.hcLinkSource.href = url;
    }

    function parseSalesSummary(data) {
        const ev = Array.isArray(data.events) && data.events[0] ? data.events[0] : {};
        const merch = Array.isArray(data.merch) ? data.merch : [];

        const sumGroup = (keyword) => merch
            .filter(m => String(m.productName || '').includes(keyword))
            .reduce((acc, m) => ({
                confirmed: acc.confirmed + (Number(m.confirmed) || 0),
                online: acc.online + (Number(m.online) || 0),
                pos: acc.pos + (Number(m.pos) || 0),
                remaining: acc.remaining + (Number(m.remaining) || 0)
            }), { confirmed: 0, online: 0, pos: 0, remaining: 0 });

        const polo = sumGroup('คอปก');
        const round = sumGroup('คอกลม');
        const cup = sumGroup('แก้วน้ำ');
        const coin = sumGroup('เหรียญ');

        return {
            table_booked: Number(ev.tables?.confirmed ?? 0),
            table_total: Number(ev.totalTables ?? 174),
            table_free: Number(ev.freeTables ?? 0),
            polo_total: polo.confirmed,
            polo_online: polo.online,
            polo_pos: polo.pos,
            round_total: round.confirmed,
            round_online: round.online,
            round_pos: round.pos,
            cup_total: cup.confirmed,
            cup_online: cup.online,
            cup_pos: cup.pos,
            cup_rem: cup.remaining,
            coin_total: coin.confirmed,
            coin_online: coin.online,
            coin_pos: coin.pos,
            coin_rem: coin.remaining,
            source_url: state.settings.homecoming_stats?.source_url || 'https://homecoming.udontech.ac.th/',
            generatedAt: data.generatedAt || new Date().toISOString()
        };
    }

    async function fetchHomecomingLiveStats(manual = false) {
        if (el.hcUpdatedAt) el.hcUpdatedAt.textContent = 'กำลังดึงข้อมูลสด...';
        const endpoints = [
            '/api/homecoming',
            '/.netlify/functions/homecoming',
            'https://homecoming.udontech.ac.th/api/public/sales-summary'
        ];

        for (const ep of endpoints) {
            try {
                const res = await fetch(ep, { headers: { Accept: 'application/json' } });
                if (!res.ok) continue;
                const json = await res.json();
                if (!json || (!json.merch && !json.events)) continue;

                const parsed = parseSalesSummary(json);
                renderHomecomingStats(parsed);
                if (el.hcUpdatedAt) {
                    el.hcUpdatedAt.textContent = `อัปเดตสด: ${formatDateTime(parsed.generatedAt)}`;
                }
                if (manual) showToast('อัปเดตยอดงานคืนสู่เหย้าล่าสุดแล้ว', 'success');
                return true;
            } catch {
                // Try next endpoint
            }
        }

        if (el.hcUpdatedAt) el.hcUpdatedAt.textContent = 'แสดงข้อมูลล่าสุดที่บันทึกไว้';
        if (manual) showToast('ไม่สามารถดึงข้อมูลสดได้ในโหมดออฟไลน์/ติด CORS', 'error');
        return false;
    }

    function applyRoleUI() {
        document.body.classList.remove('role-user', 'role-editor', 'role-admin');
        document.body.classList.add(`role-${state.role}`);
        el.btnRoleSwitch.classList.toggle('is-user', state.role === 'user');
        if (state.role === 'admin') {
            el.roleStatusText.textContent = state.currentUserName ? `Admin (${state.currentUserName})` : 'สิทธิ์: Admin';
        } else if (state.role === 'editor') {
            el.roleStatusText.textContent = `Editor (${state.currentUserName || 'ผู้ช่วย'})`;
        } else {
            el.roleStatusText.textContent = 'สิทธิ์: ผู้ใช้งานทั่วไป';
        }
    }

    async function saveSettings(nextSettings) {
        state.settings = { ...DEFAULT_SETTINGS, ...nextSettings };
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
        applySettings();

        if (state.isOnline && state.supabase) {
            try {
                await state.supabase.from('app_settings').upsert({
                    id: 'default',
                    site_title: state.settings.site_title,
                    site_subtitle: state.settings.site_subtitle,
                    logo_url: state.settings.logo_url,
                    font_size: Number(state.settings.font_size) || 20,
                    theme_color: state.settings.theme_color,
                    allow_user_tick: Boolean(state.settings.allow_user_tick),
                    admin_pin: state.settings.admin_pin_hash || '',
                    staff_users: state.settings.staff_users || [],
                    homecoming_stats: state.settings.homecoming_stats || DEFAULT_SETTINGS.homecoming_stats
                });
            } catch {
                // Keep local settings even if app_settings table hasn't been created yet
            }
        }
    }

    // --- Utilities ---
    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        el.toastContainer.appendChild(toast);
        setTimeout(() => toast.remove(), 3400);
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatDate(dateStr) {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' });
    }

    function formatDateTime(dateStr) {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return dateStr;
        return d.toLocaleString('th-TH', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function generateId() {
        if (window.crypto && typeof window.crypto.randomUUID === 'function') {
            return window.crypto.randomUUID();
        }
        return 'task-' + Date.now() + '-' + Math.random().toString(16).slice(2, 8);
    }

    function normalizeTask(raw) {
        const progress = Number(raw.progress);
        return {
            id: raw.id || generateId(),
            title: String(raw.title || 'งานไม่มีชื่อ').trim(),
            description: String(raw.description || '').trim(),
            assignee: String(raw.assignee || '').trim(),
            category: String(raw.category || 'ทั่วไป').trim() || 'ทั่วไป',
            progress: [0, 25, 50, 75, 100].includes(progress) ? progress : 0,
            due_date: raw.due_date || '',
            extra_notes: Array.isArray(raw.extra_notes) ? raw.extra_notes : [],
            updated_at: raw.updated_at || new Date().toISOString()
        };
    }

    // --- Storage Layer (LocalStorage + Supabase) ---
    function loadLocalTasks() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_TASKS));
                return DEMO_TASKS.map(normalizeTask);
            }
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed.map(normalizeTask) : [];
        } catch {
            return DEMO_TASKS.map(normalizeTask);
        }
    }

    function saveLocalTasks(tasks) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    }

    async function initSupabaseFromSavedConfig() {
        try {
            const saved = JSON.parse(localStorage.getItem(SUPABASE_CFG_KEY) || 'null');
            const cfg = (saved && saved.url && saved.key) ? saved : DEFAULT_SUPABASE_CONFIG;
            if (cfg && cfg.url && cfg.key && window.supabase) {
                el.supabaseUrlInput.value = cfg.url;
                el.supabaseKeyInput.value = cfg.key;
                return await connectSupabase(cfg.url, cfg.key, true);
            }
        } catch {
            // Fallback to local mode
        }
        return false;
    }

    async function connectSupabase(url, key, silent = false) {
        if (!window.supabase) {
            showToast('ไม่พบไลบรารี Supabase กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต', 'error');
            return false;
        }
        try {
            const cleanUrl = url.trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
            const cleanKey = key.trim();
            const client = window.supabase.createClient(cleanUrl, cleanKey);
            const { data, error } = await client
                .from('tasks')
                .select('*')
                .order('updated_at', { ascending: false });

            if (error) throw error;

            state.supabase = client;
            state.isOnline = true;
            localStorage.setItem(SUPABASE_CFG_KEY, JSON.stringify({ url: cleanUrl, key: cleanKey }));
            el.supabaseUrlInput.value = cleanUrl;
            state.tasks = (data || []).map(normalizeTask);

            // Sync app_settings from Supabase so all devices see the same title/logo/theme/staff
            try {
                const { data: remoteSettings } = await client
                    .from('app_settings')
                    .select('*')
                    .eq('id', 'default')
                    .maybeSingle();
                if (remoteSettings) {
                    state.settings = {
                        ...DEFAULT_SETTINGS,
                        ...state.settings,
                        site_title: remoteSettings.site_title || DEFAULT_SETTINGS.site_title,
                        site_subtitle: remoteSettings.site_subtitle ?? DEFAULT_SETTINGS.site_subtitle,
                        logo_url: remoteSettings.logo_url ?? '',
                        font_size: Number(remoteSettings.font_size) || 20,
                        theme_color: remoteSettings.theme_color || DEFAULT_SETTINGS.theme_color,
                        allow_user_tick: Boolean(remoteSettings.allow_user_tick),
                        admin_pin_hash: remoteSettings.admin_pin || state.settings.admin_pin_hash,
                        staff_users: Array.isArray(remoteSettings.staff_users) ? remoteSettings.staff_users : []
                    };
                    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
                    applySettings();
                }
            } catch {
                // Ignore if app_settings doesn't exist yet
            }

            updateDbBadge();
            renderAll();
            if (!silent) showToast('เชื่อมต่อ Supabase และซิงค์ข้อมูลสำเร็จ', 'success');
            return true;
        } catch (err) {
            state.supabase = null;
            state.isOnline = false;
            updateDbBadge();
            if (!silent) showToast('เชื่อมต่อ Supabase ไม่สำเร็จ: ' + (err.message || 'ตรวจสอบ URL/Key และตาราง tasks'), 'error');
            return false;
        }
    }

    function updateDbBadge() {
        if (state.isOnline) {
            el.dbStatusBtn.classList.remove('status-local');
            el.dbStatusBtn.classList.add('status-online');
            el.dbStatusText.textContent = 'เชื่อมต่อ Supabase แล้ว';
        } else {
            el.dbStatusBtn.classList.add('status-local');
            el.dbStatusBtn.classList.remove('status-online');
            el.dbStatusText.textContent = 'โหมดทดลอง (Local)';
        }
    }

    async function createTask(taskData) {
        const task = normalizeTask({ ...taskData, updated_at: new Date().toISOString() });
        if (state.isOnline && state.supabase) {
            const payload = { ...task };
            delete payload.id;
            if (!payload.due_date) payload.due_date = null;
            const { data, error } = await state.supabase.from('tasks').insert([payload]).select().single();
            if (error) throw error;
            state.tasks.unshift(normalizeTask(data));
        } else {
            state.tasks.unshift(task);
            saveLocalTasks(state.tasks);
        }
        renderAll();
    }

    async function updateTask(id, patch) {
        const idx = state.tasks.findIndex(t => t.id === id);
        if (idx === -1) return null;

        const updated = normalizeTask({
            ...state.tasks[idx],
            ...patch,
            updated_at: new Date().toISOString()
        });

        if (state.isOnline && state.supabase) {
            const payload = {
                title: updated.title,
                description: updated.description,
                assignee: updated.assignee,
                category: updated.category,
                progress: updated.progress,
                due_date: updated.due_date || null,
                extra_notes: updated.extra_notes
            };
            const { data, error } = await state.supabase.from('tasks').update(payload).eq('id', id).select().single();
            if (error) throw error;
            state.tasks[idx] = normalizeTask(data);
        } else {
            state.tasks[idx] = updated;
            saveLocalTasks(state.tasks);
        }

        renderAll();
        if (state.selectedTaskId === id) {
            renderDrawer(state.tasks[idx]);
        }
        return state.tasks[idx];
    }

    async function deleteTask(id) {
        if (state.isOnline && state.supabase) {
            const { error } = await state.supabase.from('tasks').delete().eq('id', id);
            if (error) throw error;
        }
        state.tasks = state.tasks.filter(t => t.id !== id);
        if (!state.isOnline) saveLocalTasks(state.tasks);
        if (state.selectedTaskId === id) closeDrawer();
        renderAll();
    }

    // --- Rendering ---
    function getFilteredTasks() {
        const q = state.search.trim().toLowerCase();
        return state.tasks.filter(t => {
            if (state.filter === 'completed' && t.progress !== 100) return false;
            if (state.filter === 'incomplete' && t.progress === 100) return false;
            if (state.assignee !== 'all' && t.assignee !== state.assignee) return false;
            if (q) {
                const hay = `${t.title} ${t.assignee} ${t.category} ${t.description}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }

    function renderOverview() {
        const total = state.tasks.length;
        const completed = state.tasks.filter(t => t.progress === 100).length;
        const incomplete = total - completed;
        const avgPercent = total === 0
            ? 0
            : Math.round(state.tasks.reduce((sum, t) => sum + t.progress, 0) / total);

        const circumference = 2 * Math.PI * 50; // r=50 -> 314.16
        const offset = circumference - (avgPercent / 100) * circumference;
        el.overviewDonutFill.style.strokeDashoffset = offset.toFixed(2);
        const overviewTone = getProgressTone(avgPercent);
        el.overviewDonutFill.style.stroke =
            overviewTone === 'done' ? 'var(--success)' :
            overviewTone === 'mid' ? 'var(--primary)' : 'var(--orange)';
        el.overviewPercent.textContent = `${avgPercent}%`;

        el.kpiTotalCount.textContent = total;
        el.kpiDoneCount.textContent = completed;
        el.kpiPendingCount.textContent = incomplete;

        const doneRate = total ? Math.round((completed / total) * 100) : 0;
        const pendingRate = total ? 100 - doneRate : 0;
        el.kpiDoneRatio.textContent = `${doneRate}% ของงานทั้งหมด`;
        el.kpiPendingRatio.textContent = `${pendingRate}% อยู่ระหว่างดำเนินการ`;

        el.countAll.textContent = total;
        el.countCompleted.textContent = completed;
        el.countIncomplete.textContent = incomplete;
    }

    function renderAssigneeOptions() {
        const current = state.assignee;
        const assignees = [...new Set(state.tasks.map(t => t.assignee).filter(Boolean))].sort();
        el.assigneeFilter.innerHTML = '<option value="all">ผู้รับผิดชอบทั้งหมด</option>' +
            assignees.map(a => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`).join('');
        el.assigneeFilter.value = assignees.includes(current) ? current : 'all';
        state.assignee = el.assigneeFilter.value;
    }

    function renderTable() {
        const list = getFilteredTasks();
        if (list.length === 0) {
            el.taskTbody.innerHTML = '';
            el.emptyState.classList.remove('hidden');
            return;
        }
        el.emptyState.classList.add('hidden');

        el.taskTbody.innerHTML = list.map(task => {
            const isDone = task.progress === 100;
            const tone = getProgressTone(task.progress);
            const allowTick = canEditProgress();
            const milestoneCells = MILESTONES.map(pct => {
                const checked = task.progress >= pct;
                const extraCls = pct === 100 ? 'milestone-100' : '';
                return `
                    <td class="text-center">
                        <button
                            type="button"
                            class="milestone-btn ${checked ? 'checked' : ''} ${extraCls}"
                            data-action="set-milestone"
                            data-id="${escapeHtml(task.id)}"
                            data-pct="${pct}"
                            ${allowTick ? '' : 'disabled style="cursor:not-allowed;opacity:0.75"'}
                            title="${allowTick ? `คลิกเพื่อตั้งค่าความคืบหน้าเป็น ${pct}%` : 'โหมดผู้ใช้งานทั่วไป (ดูอย่างเดียว)'}"
                            aria-label="ตั้งค่า ${escapeHtml(task.title)} เป็น ${pct}%"
                        >✓</button>
                    </td>
                `;
            }).join('');

            const notesCount = task.extra_notes ? task.extra_notes.length : 0;

            return `
                <tr>
                    <td>
                        <button type="button" class="task-title-btn" data-action="view" data-id="${escapeHtml(task.id)}">
                            <span>${escapeHtml(task.title)}</span>
                        </button>
                        <div class="task-submeta">
                            <span class="badge ${isDone ? 'badge-success' : 'badge-neutral'}">${escapeHtml(task.category)}</span>
                            ${task.due_date ? `<span>กำหนดส่ง: ${escapeHtml(formatDate(task.due_date))}</span>` : ''}
                            ${notesCount > 0 ? `<span>• ข้อมูลเพิ่มเติม ${notesCount} รายการ</span>` : ''}
                        </div>
                    </td>
                    <td>${escapeHtml(task.assignee || '-')}</td>
                    ${milestoneCells}
                    <td class="progress-cell">
                        <div class="progress-row">
                            <span>${isDone ? 'ดำเนินการเรียบร้อย' : 'กำลังดำเนินการ'}</span>
                            <strong>${task.progress}%</strong>
                        </div>
                        <div class="progress-track">
                            <div class="progress-fill ${tone}" style="width: ${task.progress}%"></div>
                        </div>
                    </td>
                    <td class="text-right">
                        <div class="row-actions">
                            <button type="button" class="action-mini" data-action="view" data-id="${escapeHtml(task.id)}">ดูรายละเอียด</button>
                            <button type="button" class="action-mini admin-only" data-action="edit" data-id="${escapeHtml(task.id)}">แก้ไข</button>
                            <button type="button" class="action-mini danger admin-only" data-action="delete" data-id="${escapeHtml(task.id)}">ลบ</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderInfographicChart() {
        const list = getFilteredTasks();
        if (!el.infographicChart) return;
        if (list.length === 0) {
            el.infographicChart.innerHTML = '<p style="margin:0;color:var(--text-muted);font-size:0.9rem;">ไม่มีข้อมูลสำหรับแสดงกราฟ</p>';
            el.btnToggleChartAll.classList.add('hidden');
            el.chartSubtitleText.textContent = 'ไม่มีรายการในหมวดหมู่ที่เลือก';
            return;
        }

        const LIMIT = 5;
        const hasMore = list.length > LIMIT;
        const visibleList = (hasMore && !state.chartShowAll) ? list.slice(0, LIMIT) : list;

        const filterName = state.filter === 'completed'
            ? 'งานที่สำเร็จแล้ว (100%)'
            : state.filter === 'incomplete'
                ? 'งานที่ยังไม่สำเร็จ'
                : 'ภาพรวมทั้งหมด';

        el.chartSubtitleText.textContent = hasMore && !state.chartShowAll
            ? `แสดง 5 จาก ${list.length} รายการ (${filterName})`
            : `แสดงทั้งหมด ${list.length} รายการ (${filterName})`;

        if (hasMore) {
            el.btnToggleChartAll.classList.remove('hidden');
            el.btnToggleChartAll.textContent = state.chartShowAll ? 'ย่อเหลือ 5 รายการ' : `ดูทั้งหมด (${list.length})`;
        } else {
            el.btnToggleChartAll.classList.add('hidden');
        }

        el.infographicChart.innerHTML = visibleList.map((task, idx) => {
            const tone = getProgressTone(task.progress);
            return `
                <div class="info-bar-row" data-chart-id="${escapeHtml(task.id)}" title="คลิกเพื่อดูรายละเอียด: ${escapeHtml(task.title)}">
                    <div class="info-bar-label">
                        <span class="info-bar-num">${idx + 1}</span>
                        <span class="info-bar-name">${escapeHtml(task.title)}</span>
                    </div>
                    <div class="info-bar-track">
                        <div class="info-bar-fill ${tone}" style="width: ${task.progress}%"></div>
                    </div>
                    <div class="info-bar-pct ${tone}">${task.progress}%</div>
                </div>
            `;
        }).join('');
    }

    function renderAll() {
        renderOverview();
        renderAssigneeOptions();
        renderTable();
        renderInfographicChart();
    }

    // --- Drawer (Task Detail & Extra Notes) ---
    function openDrawer(taskId) {
        const task = state.tasks.find(t => t.id === taskId);
        if (!task) return;
        state.selectedTaskId = taskId;
        renderDrawer(task);
        el.detailBackdrop.classList.remove('hidden');
        el.detailDrawer.classList.remove('hidden');
    }

    function closeDrawer() {
        state.selectedTaskId = null;
        el.detailBackdrop.classList.add('hidden');
        el.detailDrawer.classList.add('hidden');
    }

    function renderDrawer(task) {
        const isDone = task.progress === 100;
        el.detailCategoryBadge.textContent = task.category || 'ทั่วไป';
        el.detailTitle.textContent = task.title;
        el.detailAssignee.textContent = task.assignee || 'ยังไม่ระบุ';
        el.detailDueDate.textContent = formatDate(task.due_date);
        el.detailUpdatedAt.textContent = formatDateTime(task.updated_at);
        el.detailDescription.textContent = task.description || 'ไม่มีรายละเอียดเพิ่มเติม';

        el.detailStatusPill.className = 'badge ' + (isDone ? 'badge-success' : 'badge-warning');
        el.detailStatusPill.textContent = isDone ? '100% - ดำเนินการเรียบร้อย' : `${task.progress}% - กำลังดำเนินการ`;

        el.detailStepper.querySelectorAll('.step-card').forEach(btn => {
            const step = Number(btn.dataset.step);
            btn.classList.toggle('active', task.progress >= step);
        });

        const notes = task.extra_notes || [];
        el.detailNotesCount.textContent = `${notes.length} รายการ`;
        if (notes.length === 0) {
            el.detailNotesList.innerHTML = '<li class="note-item"><p class="note-item-text" style="color: var(--text-muted)">ยังไม่มีข้อมูลเพิ่มเติม สามารถพิมพ์บันทึกด้านบนได้</p></li>';
        } else {
            el.detailNotesList.innerHTML = notes
                .slice()
                .reverse()
                .map(n => `
                    <li class="note-item">
                        <div class="note-item-head">
                            <strong>${escapeHtml(n.author || 'ผู้บันทึก')}</strong>
                            <span>${escapeHtml(formatDateTime(n.created_at))}</span>
                        </div>
                        <p class="note-item-text">${escapeHtml(n.text)}</p>
                    </li>
                `).join('');
        }
    }

    // --- Modals ---
    function openModal(modalId) {
        document.getElementById(modalId).classList.remove('hidden');
    }

    function closeModal(modalId) {
        document.getElementById(modalId).classList.add('hidden');
    }

    function openTaskModal(task = null) {
        if (task) {
            el.taskModalTitle.textContent = 'แก้ไขข้อมูลงาน';
            el.taskIdInput.value = task.id;
            el.taskTitleInput.value = task.title;
            el.taskAssigneeInput.value = task.assignee;
            el.taskCategoryInput.value = task.category;
            el.taskProgressInput.value = String(task.progress);
            el.taskDueDateInput.value = task.due_date || '';
            el.taskDescriptionInput.value = task.description;
        } else {
            el.taskModalTitle.textContent = 'เพิ่มงานใหม่';
            el.taskForm.reset();
            el.taskIdInput.value = '';
            el.taskCategoryInput.value = 'ทั่วไป';
            el.taskProgressInput.value = '0';
        }
        openModal('task-modal');
        el.taskTitleInput.focus();
    }

    // --- CSV / Google Sheets Import & Export ---
    function parseCsvLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
                if (inQuotes && line[i + 1] === '"') {
                    current += '"';
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (ch === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += ch;
            }
        }
        result.push(current.trim());
        return result;
    }

    function isTruthyCheck(val) {
        const s = String(val || '').trim().toLowerCase();
        return ['true', '1', 'yes', 'y', '✓', '✔', 'x', 'สำเร็จ', 'เรียบร้อย', 'done'].includes(s);
    }

    async function importCsvText(csvText) {
        const lines = csvText.split(/\r?\n/).filter(l => l.trim() !== '');
        if (lines.length < 2) {
            showToast('ไม่พบข้อมูลในไฟล์ CSV (ต้องมีหัวตารางและอย่างน้อย 1 แถว)', 'error');
            return;
        }

        const headers = parseCsvLine(lines[0]).map(h => h.toLowerCase());
        const findCol = (keywords) => headers.findIndex(h => keywords.some(k => h.includes(k)));

        const idxTitle = findCol(['ชื่องาน', 'title', 'งาน', 'task', 'รายการ']);
        const idxAssignee = findCol(['ผู้รับผิดชอบ', 'assignee', 'owner', 'ผู้ดูแล']);
        const idxCategory = findCol(['หมวดหมู่', 'category', 'กลุ่ม']);
        const idx25 = findCol(['25']);
        const idx50 = findCol(['50']);
        const idx75 = findCol(['75']);
        const idx100 = findCol(['100', 'เรียบร้อย']);
        const idxProgress = findCol(['progress', 'ความคืบหน้า']);

        let imported = 0;
        for (let i = 1; i < lines.length; i++) {
            const cols = parseCsvLine(lines[i]);
            const title = (idxTitle >= 0 ? cols[idxTitle] : cols[0]) || '';
            if (!title.trim()) continue;

            let progress = 0;
            if (idx100 >= 0 && isTruthyCheck(cols[idx100])) progress = 100;
            else if (idx75 >= 0 && isTruthyCheck(cols[idx75])) progress = 75;
            else if (idx50 >= 0 && isTruthyCheck(cols[idx50])) progress = 50;
            else if (idx25 >= 0 && isTruthyCheck(cols[idx25])) progress = 25;
            else if (idxProgress >= 0) {
                const num = parseInt(cols[idxProgress], 10);
                if ([0, 25, 50, 75, 100].includes(num)) progress = num;
            }

            await createTask({
                title: title.trim(),
                assignee: idxAssignee >= 0 ? cols[idxAssignee] || '' : '',
                category: idxCategory >= 0 ? cols[idxCategory] || 'นำเข้าจาก Sheet' : 'นำเข้าจาก Sheet',
                progress
            });
            imported++;
        }

        closeModal('import-modal');
        showToast(`นำเข้าข้อมูลสำเร็จ ${imported} รายการ`, 'success');
    }

    function exportTasksToCsv() {
        const headers = ['ชื่องาน', 'ผู้รับผิดชอบ', 'หมวดหมู่', 'ดำเนินการ 25%', 'ดำเนินการ 50%', 'ดำเนินการ 75%', 'ดำเนินการ 100% เรียบร้อย', 'ความคืบหน้า (%)', 'กำหนดส่ง', 'รายละเอียด'];
        const rows = state.tasks.map(t => [
            t.title,
            t.assignee,
            t.category,
            t.progress >= 25 ? 'TRUE' : 'FALSE',
            t.progress >= 50 ? 'TRUE' : 'FALSE',
            t.progress >= 75 ? 'TRUE' : 'FALSE',
            t.progress >= 100 ? 'TRUE' : 'FALSE',
            t.progress,
            t.due_date || '',
            t.description
        ]);

        const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
        const csv = '\uFEFF' + [headers, ...rows].map(r => r.map(escapeCsv).join(',')).join('\r\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `progress-tracker-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('ส่งออกไฟล์ CSV เรียบร้อยแล้ว', 'success');
    }

    // --- Event Listeners ---
    function bindEvents() {
        // Filter tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                state.filter = btn.dataset.filter;
                document.querySelectorAll('.tab-btn').forEach(b => {
                    const active = b.dataset.filter === state.filter;
                    b.classList.toggle('active', active);
                    b.setAttribute('aria-selected', String(active));
                });
                renderTable();
                renderInfographicChart();
            });
        });

        // KPI quick-jump filter
        document.querySelectorAll('[data-filter-jump]').forEach(card => {
            card.addEventListener('click', () => {
                const target = card.dataset.filterJump;
                const tab = document.querySelector(`.tab-btn[data-filter="${target}"]`);
                if (tab) tab.click();
            });
        });

        el.searchInput.addEventListener('input', (e) => {
            state.search = e.target.value;
            renderTable();
            renderInfographicChart();
        });

        el.assigneeFilter.addEventListener('change', (e) => {
            state.assignee = e.target.value;
            renderTable();
            renderInfographicChart();
        });

        // Table actions (delegation)
        el.taskTbody.addEventListener('click', async (e) => {
            const btn = e.target.closest('[data-action]');
            if (!btn) return;
            const action = btn.dataset.action;
            const id = btn.dataset.id;
            const task = state.tasks.find(t => t.id === id);
            if (!task) return;

            if (action === 'set-milestone') {
                if (!canEditProgress()) {
                    showToast('สิทธิ์ผู้ใช้งานทั่วไปไม่สามารถแก้ไขความคืบหน้าได้', 'error');
                    return;
                }
                const clickedPct = Number(btn.dataset.pct);
                const nextPct = task.progress === clickedPct ? Math.max(0, clickedPct - 25) : clickedPct;
                try {
                    await updateTask(id, { progress: nextPct });
                    showToast(`อัปเดต "${task.title}" เป็น ${nextPct}%`, 'success');
                } catch (err) {
                    showToast('อัปเดตไม่สำเร็จ: ' + err.message, 'error');
                }
            } else if (action === 'view') {
                openDrawer(id);
            } else if (action === 'edit') {
                openTaskModal(task);
            } else if (action === 'delete') {
                if (confirm(`ต้องการลบงาน "${task.title}" ใช่หรือไม่?`)) {
                    try {
                        await deleteTask(id);
                        showToast('ลบรายการงานเรียบร้อยแล้ว', 'success');
                    } catch (err) {
                        showToast('ลบไม่สำเร็จ: ' + err.message, 'error');
                    }
                }
            }
        });

        // Drawer events
        document.getElementById('btn-close-drawer').addEventListener('click', closeDrawer);
        el.detailBackdrop.addEventListener('click', closeDrawer);

        el.detailStepper.addEventListener('click', async (e) => {
            const card = e.target.closest('[data-step]');
            if (!card || !state.selectedTaskId) return;
            if (!canEditProgress()) {
                showToast('สิทธิ์ผู้ใช้งานทั่วไปไม่สามารถแก้ไขความคืบหน้าได้', 'error');
                return;
            }
            const step = Number(card.dataset.step);
            try {
                await updateTask(state.selectedTaskId, { progress: step });
                showToast(`อัปเดตความคืบหน้าเป็น ${step}% แล้ว`, 'success');
            } catch (err) {
                showToast('อัปเดตไม่สำเร็จ: ' + err.message, 'error');
            }
        });

        el.formAddNote.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!state.selectedTaskId) return;
            const text = el.noteInput.value.trim();
            if (!text) return;
            const task = state.tasks.find(t => t.id === state.selectedTaskId);
            if (!task) return;

            const nextNotes = [
                ...(task.extra_notes || []),
                {
                    id: generateId(),
                    author: el.noteAuthor.value.trim() || 'ผู้ใช้งาน',
                    text,
                    created_at: new Date().toISOString()
                }
            ];

            try {
                await updateTask(task.id, { extra_notes: nextNotes });
                el.noteInput.value = '';
                showToast('เพิ่มข้อมูลเพิ่มเติมเรียบร้อยแล้ว', 'success');
            } catch (err) {
                showToast('บันทึกข้อมูลเพิ่มเติมไม่สำเร็จ: ' + err.message, 'error');
            }
        });

        document.getElementById('btn-drawer-edit').addEventListener('click', () => {
            const task = state.tasks.find(t => t.id === state.selectedTaskId);
            if (task) openTaskModal(task);
        });

        document.getElementById('btn-drawer-delete').addEventListener('click', async () => {
            const task = state.tasks.find(t => t.id === state.selectedTaskId);
            if (!task) return;
            if (confirm(`ต้องการลบงาน "${task.title}" ใช่หรือไม่?`)) {
                await deleteTask(task.id);
                showToast('ลบรายการงานเรียบร้อยแล้ว', 'success');
            }
        });

        // Topbar buttons
        document.getElementById('btn-add-task').addEventListener('click', () => openTaskModal(null));
        document.getElementById('btn-export-csv').addEventListener('click', exportTasksToCsv);
        document.getElementById('btn-import-sheet').addEventListener('click', () => openModal('import-modal'));
        el.dbStatusBtn.addEventListener('click', () => openModal('db-modal'));

        // Modal close buttons
        document.querySelectorAll('[data-close-modal]').forEach(btn => {
            btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
        });

        // Task CRUD Form
        el.taskForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = el.taskIdInput.value;
            const payload = {
                title: el.taskTitleInput.value.trim(),
                assignee: el.taskAssigneeInput.value.trim(),
                category: el.taskCategoryInput.value.trim() || 'ทั่วไป',
                progress: Number(el.taskProgressInput.value),
                due_date: el.taskDueDateInput.value,
                description: el.taskDescriptionInput.value.trim()
            };

            try {
                if (id) {
                    await updateTask(id, payload);
                    showToast('แก้ไขข้อมูลงานเรียบร้อยแล้ว', 'success');
                } else {
                    await createTask(payload);
                    showToast('เพิ่มงานใหม่เรียบร้อยแล้ว', 'success');
                }
                closeModal('task-modal');
            } catch (err) {
                showToast('บันทึกไม่สำเร็จ: ' + err.message, 'error');
            }
        });

        // Supabase Form
        el.dbForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const ok = await connectSupabase(el.supabaseUrlInput.value, el.supabaseKeyInput.value, false);
            if (ok) closeModal('db-modal');
        });

        document.getElementById('btn-disconnect-db').addEventListener('click', () => {
            localStorage.removeItem(SUPABASE_CFG_KEY);
            state.supabase = null;
            state.isOnline = false;
            state.tasks = loadLocalTasks();
            updateDbBadge();
            renderAll();
            closeModal('db-modal');
            showToast('สลับกลับมาใช้โหมด Local แล้ว');
        });

        // Import CSV / Google Sheets
        document.getElementById('btn-fetch-sheet').addEventListener('click', async () => {
            const url = el.sheetCsvUrlInput.value.trim();
            if (!url) {
                showToast('กรุณาวางลิงก์ CSV จาก Google Sheets', 'error');
                return;
            }
            try {
                const res = await fetch(url);
                if (!res.ok) throw new Error('ไม่สามารถดึงข้อมูลจากลิงก์ได้');
                const text = await res.text();
                await importCsvText(text);
            } catch (err) {
                showToast('ดึงข้อมูลไม่สำเร็จ (ลองดาวน์โหลดเป็น .CSV แล้วอัปโหลดแทน): ' + err.message, 'error');
            }
        });

        el.csvFileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async (ev) => {
                await importCsvText(ev.target.result);
                el.csvFileInput.value = '';
            };
            reader.readAsText(file, 'UTF-8');
        });

        // Infographic Bar Chart click -> open detail
        el.infographicChart.addEventListener('click', (e) => {
            const row = e.target.closest('[data-chart-id]');
            if (row) openDrawer(row.dataset.chartId);
        });

        if (el.btnRefreshHc) {
            el.btnRefreshHc.addEventListener('click', () => fetchHomecomingLiveStats(true));
        }

        el.btnToggleChartAll.addEventListener('click', () => {
            state.chartShowAll = !state.chartShowAll;
            renderInfographicChart();
        });

        // Role Switching (Admin/Editor <-> User)
        el.btnRoleSwitch.addEventListener('click', () => {
            if (state.role !== 'user') {
                state.role = 'user';
                state.currentUserName = '';
                sessionStorage.removeItem('admin_unlocked');
                sessionStorage.removeItem('admin_role');
                sessionStorage.removeItem('admin_name');
                applyRoleUI();
                renderTable();
                showToast('สลับเป็นมุมมองผู้ใช้งานทั่วไปแล้ว');
            } else {
                el.pinUsername.value = '';
                el.pinInput.value = '';
                openModal('pin-modal');
                el.pinInput.focus();
            }
        });

        el.pinForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = el.pinUsername.value.trim().toLowerCase();
            const pin = el.pinInput.value.trim();
            const pinHash = await hashPassword(pin);
            const expectedMainHash = state.settings.admin_pin_hash || await hashPassword('1234');

            if (!username && pinHash === expectedMainHash) {
                state.role = 'admin';
                state.currentUserName = '';
            } else {
                const matched = (state.settings.staff_users || []).find(
                    u => u.username.toLowerCase() === username && (u.pin_hash ? u.pin_hash === pinHash : u.pin === pin)
                );
                if (!matched) {
                    showToast('ชื่อผู้ใช้หรือรหัสผ่าน / PIN ไม่ถูกต้อง', 'error');
                    return;
                }
                state.role = matched.role === 'admin' ? 'admin' : 'editor';
                state.currentUserName = matched.name || matched.username;
            }

            sessionStorage.setItem('admin_unlocked', '1');
            sessionStorage.setItem('admin_role', state.role);
            sessionStorage.setItem('admin_name', state.currentUserName);
            applyRoleUI();
            renderTable();
            closeModal('pin-modal');
            showToast(`เข้าสู่ระบบสิทธิ์ ${state.role.toUpperCase()} เรียบร้อยแล้ว`, 'success');
        });

        // Staff Management inside Admin Settings
        let draftStaffUsers = [];

        function renderStaffList() {
            if (draftStaffUsers.length === 0) {
                el.staffList.innerHTML = '<li class="staff-item" style="color:var(--text-muted)">ยังไม่มีบัญชีทีมงานเพิ่มเติม (ใช้ PIN หลัก Admin อย่างเดียว)</li>';
                return;
            }
            el.staffList.innerHTML = draftStaffUsers.map(u => `
                <li class="staff-item">
                    <div>
                        <strong>${escapeHtml(u.name)}</strong>
                        <span style="color:var(--text-muted)"> (@${escapeHtml(u.username)})</span>
                        <span class="badge ${u.role === 'admin' ? 'badge-primary' : 'badge-success'}" style="margin-left:6px">${u.role === 'admin' ? 'Admin' : 'Editor'}</span>
                    </div>
                    <div class="row-actions">
                        <button type="button" class="action-mini" data-reset-staff="${escapeHtml(u.id)}">รีเซ็ตรหัส</button>
                        <button type="button" class="action-mini danger" data-remove-staff="${escapeHtml(u.id)}">ลบ</button>
                    </div>
                </li>
            `).join('');
        }

        document.getElementById('btn-add-staff').addEventListener('click', async () => {
            const name = el.staffName.value.trim();
            const username = el.staffUsername.value.trim();
            const pin = el.staffPin.value.trim();
            const role = el.staffRole.value;
            if (!name || !username || !pin) {
                showToast('กรุณากรอกชื่อ, ชื่อผู้ใช้ และรหัสผ่านให้ครบ', 'error');
                return;
            }
            if (draftStaffUsers.some(u => u.username.toLowerCase() === username.toLowerCase())) {
                showToast('ชื่อผู้ใช้นี้มีอยู่แล้ว', 'error');
                return;
            }
            const pin_hash = await hashPassword(pin);
            draftStaffUsers.push({ id: generateId(), name, username, pin_hash, role });
            el.staffName.value = '';
            el.staffUsername.value = '';
            el.staffPin.value = '';
            renderStaffList();
            showToast(`เพิ่มบัญชี ${name} แล้ว (กดบันทึกการตั้งค่าเพื่อยืนยัน)`, 'success');
        });

        el.staffList.addEventListener('click', async (e) => {
            const resetBtn = e.target.closest('[data-reset-staff]');
            if (resetBtn) {
                const user = draftStaffUsers.find(u => u.id === resetBtn.dataset.resetStaff);
                if (!user) return;
                const newPin = prompt(`ตั้งรหัสผ่านใหม่สำหรับ "${user.name}" (@${user.username}):`);
                if (newPin === null) return;
                if (!newPin.trim()) {
                    showToast('รหัสผ่านใหม่ต้องไม่เป็นค่าว่าง', 'error');
                    return;
                }
                user.pin_hash = await hashPassword(newPin.trim());
                delete user.pin;
                showToast(`รีเซ็ตรหัสผ่านของ ${user.name} แล้ว (กดบันทึกการตั้งค่าเพื่อยืนยัน)`, 'success');
                return;
            }
            const removeBtn = e.target.closest('[data-remove-staff]');
            if (!removeBtn) return;
            draftStaffUsers = draftStaffUsers.filter(u => u.id !== removeBtn.dataset.removeStaff);
            renderStaffList();
        });

        // Admin Settings Modal
        function updateLogoPreview(url) {
            if (url) {
                el.cfgLogoPreview.src = url;
                el.cfgLogoPreview.classList.remove('hidden');
                el.cfgLogoPlaceholder.classList.add('hidden');
            } else {
                el.cfgLogoPreview.removeAttribute('src');
                el.cfgLogoPreview.classList.add('hidden');
                el.cfgLogoPlaceholder.classList.remove('hidden');
            }
        }

        document.getElementById('btn-admin-settings').addEventListener('click', () => {
            const s = state.settings;
            el.cfgTitle.value = s.site_title;
            el.cfgSubtitle.value = s.site_subtitle;
            el.cfgLogoUrl.value = s.logo_url;
            el.cfgFontSize.value = String(s.font_size || 20);
            el.cfgThemeColor.value = s.theme_color || '#2563eb';
            el.cfgAdminPin.value = '';
            el.cfgAllowUserTick.checked = Boolean(s.allow_user_tick);
            const hc = { ...DEFAULT_SETTINGS.homecoming_stats, ...(s.homecoming_stats || {}) };
            el.cfgHcBooked.value = hc.table_booked;
            el.cfgHcTotal.value = hc.table_total;
            el.cfgHcPolo.value = hc.polo_total ?? hc.shirt_polo ?? 871;
            el.cfgHcRound.value = hc.round_total ?? hc.shirt_round ?? 62;
            el.cfgHcUrl.value = hc.source_url;
            draftStaffUsers = Array.isArray(s.staff_users) ? s.staff_users.map(u => ({ ...u })) : [];
            renderStaffList();
            updateLogoPreview(s.logo_url);
            openModal('admin-modal');
        });

        el.cfgLogoUrl.addEventListener('input', () => updateLogoPreview(el.cfgLogoUrl.value.trim()));

        el.cfgLogoFile.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                const dataUrl = ev.target.result;
                el.cfgLogoUrl.value = dataUrl;
                updateLogoPreview(dataUrl);
            };
            reader.readAsDataURL(file);
        });

        document.getElementById('btn-reset-logo').addEventListener('click', () => {
            el.cfgLogoUrl.value = '';
            el.cfgLogoFile.value = '';
            updateLogoPreview('');
        });

        document.querySelectorAll('.swatch').forEach(btn => {
            btn.addEventListener('click', () => {
                el.cfgThemeColor.value = btn.dataset.color;
            });
        });

        el.adminForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const newPin = el.cfgAdminPin.value.trim();
            const admin_pin_hash = newPin
                ? await hashPassword(newPin)
                : (state.settings.admin_pin_hash || await hashPassword('1234'));

            await saveSettings({
                site_title: el.cfgTitle.value.trim() || DEFAULT_SETTINGS.site_title,
                site_subtitle: el.cfgSubtitle.value.trim(),
                logo_url: el.cfgLogoUrl.value.trim(),
                font_size: Number(el.cfgFontSize.value) || 20,
                theme_color: el.cfgThemeColor.value || '#2563eb',
                admin_pin_hash,
                allow_user_tick: el.cfgAllowUserTick.checked,
                staff_users: draftStaffUsers,
                homecoming_stats: {
                    ...(state.settings.homecoming_stats || DEFAULT_SETTINGS.homecoming_stats),
                    table_booked: Number(el.cfgHcBooked.value) || 0,
                    table_total: Math.max(1, Number(el.cfgHcTotal.value) || 174),
                    polo_total: Number(el.cfgHcPolo.value) || 0,
                    round_total: Number(el.cfgHcRound.value) || 0,
                    source_url: el.cfgHcUrl.value.trim() || 'https://homecoming.udontech.ac.th/'
                }
            });
            renderTable();
            closeModal('admin-modal');
            showToast('บันทึกการตั้งค่าหลังบ้านเรียบร้อยแล้ว', 'success');
        });
    }

    // --- Init ---
    function syncRoleFromUrl() {
        if (isAdminRoute()) {
            if (sessionStorage.getItem('admin_unlocked') === '1') {
                state.role = sessionStorage.getItem('admin_role') || 'admin';
                state.currentUserName = sessionStorage.getItem('admin_name') || '';
            } else {
                state.role = 'user';
                el.pinUsername.value = '';
                el.pinInput.value = '';
                openModal('pin-modal');
                setTimeout(() => el.pinInput.focus(), 50);
            }
        } else {
            state.role = 'user';
            state.currentUserName = '';
        }
        applyRoleUI();
        renderHomecomingStats();
    }

    function renderHomecomingStats(liveData = null) {
        const hc = liveData || { ...DEFAULT_SETTINGS.homecoming_stats, ...(state.settings.homecoming_stats || {}) };
        const booked = Number(hc.table_booked) || 0;
        const total = Math.max(1, Number(hc.table_total) || 174);
        const free = hc.table_free != null ? Number(hc.table_free) : Math.max(0, total - booked);
        const pct = Math.min(100, Math.round((booked / total) * 100));

        const poloTotal = Number(hc.polo_total ?? hc.shirt_polo ?? 0);
        const poloOnline = Number(hc.polo_online ?? 0);
        const poloPos = Number(hc.polo_pos ?? hc.shirt_polo ?? 0);

        const roundTotal = Number(hc.round_total ?? hc.shirt_round ?? 0);
        const roundOnline = Number(hc.round_online ?? 0);
        const roundPos = Number(hc.round_pos ?? hc.shirt_round ?? 0);

        const cupTotal = Number(hc.cup_total ?? 0);
        const cupOnline = Number(hc.cup_online ?? 0);
        const cupPos = Number(hc.cup_pos ?? 0);
        const cupRem = Number(hc.cup_rem ?? 0);

        const coinTotal = Number(hc.coin_total ?? 0);
        const coinOnline = Number(hc.coin_online ?? 0);
        const coinPos = Number(hc.coin_pos ?? 0);
        const coinRem = Number(hc.coin_rem ?? 0);

        const url = hc.source_url || 'https://homecoming.udontech.ac.th/';

        const setTxt = (node, val) => { if (node) node.textContent = Number(val).toLocaleString('th-TH'); };

        setTxt(el.hcTableBooked, booked);
        setTxt(el.hcTableTotal, total);
        setTxt(el.hcTableFree, free);
        if (el.hcTableBar) {
            el.hcTableBar.style.width = `${pct}%`;
            el.hcTableBar.className = `progress-fill ${getProgressTone(pct)}`;
        }

        setTxt(el.hcShirtTotal, poloTotal + roundTotal);
        setTxt(el.hcPoloTotal, poloTotal);
        setTxt(el.hcPoloOnline, poloOnline);
        setTxt(el.hcPoloPos, poloPos);
        setTxt(el.hcRoundTotal, roundTotal);
        setTxt(el.hcRoundOnline, roundOnline);
        setTxt(el.hcRoundPos, roundPos);

        setTxt(el.hcCupTotal, cupTotal);
        setTxt(el.hcCupOnline, cupOnline);
        setTxt(el.hcCupPos, cupPos);
        setTxt(el.hcCupRem, cupRem);

        setTxt(el.hcCoinTotal, coinTotal);
        setTxt(el.hcCoinOnline, coinOnline);
        setTxt(el.hcCoinPos, coinPos);
        setTxt(el.hcCoinRem, coinRem);

        if (el.hcLinkSource) el.hcLinkSource.href = url;
    }

    function parseSalesSummary(data) {
        const ev = Array.isArray(data.events) && data.events[0] ? data.events[0] : {};
        const merch = Array.isArray(data.merch) ? data.merch : [];

        const sumGroup = (keyword) => merch
            .filter(m => String(m.productName || '').includes(keyword))
            .reduce((acc, m) => ({
                confirmed: acc.confirmed + (Number(m.confirmed) || 0),
                online: acc.online + (Number(m.online) || 0),
                pos: acc.pos + (Number(m.pos) || 0),
                remaining: acc.remaining + (Number(m.remaining) || 0)
            }), { confirmed: 0, online: 0, pos: 0, remaining: 0 });

        const polo = sumGroup('คอปก');
        const round = sumGroup('คอกลม');
        const cup = sumGroup('แก้วน้ำ');
        const coin = sumGroup('เหรียญ');

        return {
            table_booked: Number(ev.tables?.confirmed ?? 0),
            table_total: Number(ev.totalTables ?? 174),
            table_free: Number(ev.freeTables ?? 0),
            polo_total: polo.confirmed,
            polo_online: polo.online,
            polo_pos: polo.pos,
            round_total: round.confirmed,
            round_online: round.online,
            round_pos: round.pos,
            cup_total: cup.confirmed,
            cup_online: cup.online,
            cup_pos: cup.pos,
            cup_rem: cup.remaining,
            coin_total: coin.confirmed,
            coin_online: coin.online,
            coin_pos: coin.pos,
            coin_rem: coin.remaining,
            source_url: state.settings.homecoming_stats?.source_url || 'https://homecoming.udontech.ac.th/',
            generatedAt: data.generatedAt || new Date().toISOString()
        };
    }

    async function fetchHomecomingLiveStats(manual = false) {
        if (el.hcUpdatedAt) el.hcUpdatedAt.textContent = 'กำลังดึงข้อมูลสด...';
        const endpoints = [
            '/api/homecoming',
            '/.netlify/functions/homecoming',
            'https://homecoming.udontech.ac.th/api/public/sales-summary'
        ];

        for (const ep of endpoints) {
            try {
                const res = await fetch(ep, { headers: { Accept: 'application/json' } });
                if (!res.ok) continue;
                const json = await res.json();
                if (!json || (!json.merch && !json.events)) continue;

                const parsed = parseSalesSummary(json);
                renderHomecomingStats(parsed);
                if (el.hcUpdatedAt) {
                    el.hcUpdatedAt.textContent = `อัปเดตสด: ${formatDateTime(parsed.generatedAt)}`;
                }
                if (manual) showToast('อัปเดตยอดงานคืนสู่เหย้าล่าสุดแล้ว', 'success');
                return true;
            } catch {
                // Try next endpoint
            }
        }

        if (el.hcUpdatedAt) el.hcUpdatedAt.textContent = 'แสดงข้อมูลล่าสุดที่บันทึกไว้';
        if (manual) showToast('ไม่สามารถดึงข้อมูลสดได้ในโหมดออฟไลน์/ติด CORS', 'error');
        return false;
    }

    async function ensureHashedSettings() {
        let changed = false;
        if (!state.settings.admin_pin_hash) {
            const legacy = state.settings.admin_pin || '1234';
            state.settings.admin_pin_hash = await hashPassword(legacy);
            delete state.settings.admin_pin;
            changed = true;
        }
        if (Array.isArray(state.settings.staff_users)) {
            for (const u of state.settings.staff_users) {
                if (!u.pin_hash && u.pin) {
                    u.pin_hash = await hashPassword(u.pin);
                    delete u.pin;
                    changed = true;
                }
            }
        }
        if (changed) {
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
        }
    }

    async function init() {
        state.settings = loadLocalSettings();
        await ensureHashedSettings();
        applySettings();
        bindEvents();
        syncRoleFromUrl();
        window.addEventListener('hashchange', syncRoleFromUrl);
        const connected = await initSupabaseFromSavedConfig();
        if (!connected) {
            state.tasks = loadLocalTasks();
            updateDbBadge();
            renderAll();
        }
        fetchHomecomingLiveStats(false);
    }

    init();
})();
