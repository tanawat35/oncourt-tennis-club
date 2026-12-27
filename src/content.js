// ─────────────────────────────────────────────────────────────
//  ไฟล์ตั้งค่าเว็บไซต์ (แก้ข้อมูลธุรกิจทั้งหมดได้ที่นี่ไฟล์เดียว)
//  Every business fact on the site comes from this file.
//  Values marked SAMPLE are placeholders until the coach confirms.
// ─────────────────────────────────────────────────────────────

export const CLUB = {
  name: 'On Court Tennis Club',
  coach: 'Coach Mark',
  coachFull: 'Worradit Pathamarot',
  handle: '@markutc',
  province: { th: 'จังหวัดอุตรดิตถ์', en: 'Uttaradit, Thailand' },
  links: {
    instagram: 'https://www.instagram.com/markutc',
    facebook: 'https://www.facebook.com/oncourttennisclub',
    maps: 'https://share.google/CYWM4kL0xz8W3x4ZG',
    line: '', // SAMPLE: e.g. 'https://line.me/ti/p/~oncourt'
  },
  phone: '091-024-5124',
  promptpay: '', // PromptPay phone or national-ID. Empty = QR hidden (pay at club)
  adminPin: '2026', // PIN for #admin when the site runs without our server. Change before going live.
  openHour: 6, // SAMPLE 06:00
  closeHour: 22, // SAMPLE 22:00 (last slot starts 21:00)
  nightFrom: 18, // evening rate starts (SAMPLE)
  courts: [
    { id: 'c1', th: 'คอร์ต 1', en: 'Court 1' },
    { id: 'c2', th: 'คอร์ต 2', en: 'Court 2' },
  ],
  bookAheadDays: 14,
  demoBusy: true, // demo mode only: show a few example taken slots. Has no effect on a real server.
};

// Where photos/videos live (public/media)
export const M = (f) => ((typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_MEDIA) || './media/') + f;

// SAMPLE prices (THB)
export const COURT_RATE = { day: 300, night: 400 };

export const PROGRAMS = [
  {
    id: 'private', price: 1000, unit: 'hr', hours: 1, seats: '1:1', img: 'rally-forehand.webp',
    th: { name: 'Private 1:1', tag: 'ตัวต่อตัว', desc: 'โค้ชมาร์คดูคุณคนเดียวทั้งชั่วโมง แก้ท่าทีละจุด วางแผนการเล่นเฉพาะตัว' },
    en: { name: 'Private 1:1', tag: 'One to one', desc: 'A full hour of Coach Mark on your game alone. One fix at a time, a plan built around you.' },
  },
  {
    id: 'semi', price: 700, unit: 'person', hours: 1, seats: '1:2', img: 'kid-lesson.webp',
    th: { name: 'Semi-Private', tag: 'มากับเพื่อนหรือครอบครัว', desc: 'เรียนคู่กับเพื่อนหรือคนในครอบครัว ได้ทั้งเทคนิคและการตีโต้จริง' },
    en: { name: 'Semi-Private', tag: 'Bring a partner', desc: 'Train with a friend or family member: technique plus real live rallies.' },
  },
  {
    id: 'group', price: 450, unit: 'person', hours: 1.5, seats: '4–6', img: 'ladder-drill.webp',
    th: { name: 'Group Clinic', tag: 'กลุ่มเล็กตามระดับ', desc: 'คลาสกลุ่มแบ่งตามระดับ ดริลฟุตเวิร์กเข้มข้น จบด้วยเกมแข่งทุกครั้ง' },
    en: { name: 'Group Clinic', tag: 'Small group by level', desc: 'Level-matched group drills with footwork work, always finishing with competitive games.' },
  },
  {
    id: 'junior', price: 3200, unit: 'month', hours: 1, seats: '6–15 yrs', img: 'footwork-drill.webp',
    th: { name: 'Junior Academy', tag: 'อายุ 6–15 ปี', desc: 'หลักสูตรเด็ก 8 ครั้ง/เดือน ปูพื้นฐานถูกต้องตั้งแต่แรก จนพร้อมลงแข่งระดับเยาวชน' },
    en: { name: 'Junior Academy', tag: 'Ages 6–15', desc: '8 sessions a month. Correct fundamentals from day one, all the way to junior tournaments.' },
  },
];

export const PLANS = [
  {
    id: 'rally', price: 0,
    th: { name: 'Rally', note: 'สมัครฟรี', perks: ['รับ 50 แต้มต้อนรับ', 'สะสมแต้มทุกการจอง', 'ข่าวคลาสและแมตช์ก่อนใคร'] },
    en: { name: 'Rally', note: 'Free', perks: ['50 welcome points', 'Earn points on every booking', 'First to hear about clinics & matches'] },
  },
  {
    id: 'baseline', price: 1500, featured: true,
    th: { name: 'Baseline', note: '/เดือน', perks: ['ลดค่าคอร์ต 10% ทุกช่วงเวลา', 'จองล่วงหน้าได้ 14 วัน', 'ฟรี Group Clinic 1 ครั้ง/เดือน'] },
    en: { name: 'Baseline', note: '/month', perks: ['10% off every court booking', 'Book up to 14 days ahead', '1 free Group Clinic per month'] },
  },
  {
    id: 'ace', price: 3900,
    th: { name: 'Ace', note: '/เดือน', perks: ['คอร์ตฟรี 4 ชั่วโมง/เดือน', 'ลดค่าเรียน 20% ทุกโปรแกรม', 'Match Night รายเดือนกับโค้ช'] },
    en: { name: 'Ace', note: '/month', perks: ['4 free court hours per month', '20% off every lesson program', 'Monthly Match Night with the coach'] },
  },
];

export const LEVELS = [
  { id: 'new', th: 'เพิ่งเริ่ม', en: 'Brand new' },
  { id: 'beginner', th: 'พื้นฐาน', en: 'Beginner' },
  { id: 'intermediate', th: 'กลาง', en: 'Intermediate' },
  { id: 'advanced', th: 'แข่งขัน', en: 'Advanced / competitive' },
];

// ─── Points (SAMPLE rules — confirm with the coach) ─────────────
export const POINTS = { bahtPerPoint: 10, signupBonus: 50 };
export const TIERS = [
  { id: 'rookie', min: 0, bonus: 0, name: 'Rookie' },
  { id: 'challenger', min: 500, bonus: 0.1, name: 'Challenger' },
  { id: 'pro', min: 1500, bonus: 0.2, name: 'Pro' },
  { id: 'champion', min: 3000, bonus: 0.3, name: 'Champion' },
];
export const REWARDS = [
  { id: 'balls', pts: 100, th: 'ลูกเทนนิส 1 กระป๋อง', en: '1 can of balls' },
  { id: 'string', pts: 250, th: 'ค่าแรงขึ้นเอ็นฟรี 1 ครั้ง', en: 'Free stringing labour' },
  { id: 'court', pts: 400, th: 'เช่าคอร์ตฟรี 1 ชม.', en: '1 free court hour' },
  { id: 'private', pts: 1000, th: 'Private 1:1 ฟรี 1 ชม.', en: 'Free 1-hour private lesson' },
];

// ─── Real content from the club (photos, results) ─────────────
export const ACHIEVEMENTS = {
  athlete: { th: 'ด.ญ.สุธาสินี รัตนปกรณ์', en: 'Suthasinee Rattanapakorn' },
  results: [
    { place: '3rd', th: { t: 'รองชนะเลิศอันดับ 2 · หญิงเดี่ยว U16', e: 'PTT-พัฒนาฝีมือ ครั้งที่ 5 ประจำปี 2569 (ภาคเหนือ) · จ.เชียงราย' }, en: { t: '2nd Runner-Up · Girls’ Singles U16', e: 'PTT Tennis Skill Development No. 5, 2026 (Northern) · Chiang Rai' } },
    { place: '3rd', th: { t: 'รองชนะเลิศอันดับ 2 · หญิงเดี่ยว U16', e: 'Cross Court Club · จ.เชียงใหม่' }, en: { t: '2nd Runner-Up · Girls’ Singles U16', e: 'Cross Court Club · Chiang Mai' } },
    { place: '3rd', th: { t: 'รองชนะเลิศอันดับ 2 · หญิงเดี่ยว U18', e: 'Cross Court Club · จ.เชียงใหม่' }, en: { t: '2nd Runner-Up · Girls’ Singles U18', e: 'Cross Court Club · Chiang Mai' } },
    { place: '2nd', th: { t: 'รองชนะเลิศอันดับ 1 · หญิงคู่ U14', e: 'Cross Court Club · จ.เชียงใหม่' }, en: { t: '1st Runner-Up · Girls’ Doubles U14', e: 'Cross Court Club · Chiang Mai' } },
  ],
  photos: ['trophy.webp', 'podium.webp', 'team-tournament.webp', 'poster-ptt.webp'],
};

export const FILMS = [
  { src: 'film-feeding', wide: true, th: 'ป้อนลูกฝึกตีจริงในคอร์ต', en: 'Live-ball feeding drills' },
  { src: 'film-footwork', th: 'ฟุตเวิร์กสำหรับเด็ก', en: 'Junior footwork' },
  { src: 'film-splitstep', th: 'Split Step จังหวะเตรียมเคลื่อนที่', en: 'The split step' },
  { src: 'film-rally', th: 'ตีโต้จากเส้นหลัง', en: 'Baseline rally' },
];

export const GALLERY = [
  { f: 'serve-basket.webp', th: 'ฝึกเสิร์ฟกับตะกร้าลูก', en: 'Serve practice' },
  { f: 'kid-coach.webp', th: 'คลาสเด็กกับโค้ช', en: 'Junior lesson' },
  { f: 'racket-net.webp', th: 'สนามในร่ม On Court', en: 'Our indoor court' },
  { f: 'player-ball.webp', th: 'สมาชิกของคลับ', en: 'Club member' },
  { f: 'rally-back.webp', th: 'ตีโต้ยามเย็น', en: 'Evening rally' },
  { f: 'tee-drill.webp', th: 'ดริลฝึกจังหวะ', en: 'Timing drill' },
  { f: 'forehand-lunge.webp', th: 'โฟร์แฮนด์', en: 'Forehand' },
  { f: 'player-lifestyle.webp', th: 'Play Hard, Stay Humble', en: 'Play Hard, Stay Humble' },
  { f: 'ball-bag.webp', th: 'พร้อมลงคอร์ต', en: 'Ready to play' },
  { f: 'kid-lesson.webp', th: 'เรียนเป็นครอบครัว', en: 'Family lesson' },
];

// ─── UI copy ────────────────────────────────────────────────
export const I18N = {
  th: {
    skip: 'ข้ามไปเนื้อหาหลัก',
    nav: { coach: 'เรียนกับโค้ช', fame: 'ผลงานลูกศิษย์', strings: 'ขึ้นเอ็น', points: 'แต้มสะสม', times: 'เวลาว่าง', menu: 'เมนู', close: 'ปิด' },
    loader: 'กำลังเปิดสนาม',
    hero: {
      lead: 'สนามเทนนิสในร่ม<br>แห่งเดียวในอุตรดิตถ์', cred: 'สอนโดย Worradit Pathamarot โค้ช ITF Level 1 <span class="more">จบหลักสูตร 80 ชั่วโมงของสมาคมลอนเทนนิสฯ และ ITF</span>',
      ctaBook: 'ดูเวลาว่างและจองคอร์ต', ctaLesson: 'จองเรียนกับโค้ช',
      call: 'โทร', hint: 'ตีลูกอีกครั้ง', soundOn: 'เปิดเสียง', soundOff: 'ปิดเสียง',
    },
    times: {
      title: 'ช่องระหว่างเส้นเอ็น<br>คือเวลาว่าง',
      body: 'แตะช่องที่อยากเล่น สองแถวต่อวันคือคอร์ต 1 และคอร์ต 2 ช่องทึบมีคนจองแล้ว',
      bodyDay: 'เลือกวันและคอร์ต แล้วแตะเวลาที่อยากเล่น',
      grid: 'ตารางเวลาว่าง', weekPick: 'เลือกช่วงวัน', pick: 'ยังไม่ได้เลือกเวลา',
      free: 'ว่าง', taken: 'มีคนจองแล้ว', past: 'ผ่านไปแล้ว', wait: 'กำลังโหลด', baht: 'บาท', sample: '(ราคาตัวอย่าง)', book: 'จองช่องนี้',
      demo: 'โหมดทดลอง ช่องที่ทึบเป็นตัวอย่าง', lesson: 'อยากเรียนกับโค้ช จองเรียนที่นี่',
      quickTitle: 'จองคอร์ต', hoursLabel: 'เล่นกี่ชั่วโมง',
    },
    strings: {
      title: 'เอ็นตึงแค่ไหน<br>ถึงจะเข้ามือคุณ', body: 'เลื่อนความตึงแล้วปล่อยลูกดู ภาพนี้ขยายแรงเด้งให้เห็นชัดกว่าของจริง',
      label: 'ความตึงเอ็น', unit: 'ปอนด์', drop: 'ปล่อยลูก',
      soft: 'เอ็นยุบมาก ลูกเด้งแรง ออกแรงน้อยก็ตีถึงเส้นหลัง คุมทิศทางยากขึ้น', mid: 'กลางๆ ได้ทั้งแรงและการคุมลูก เหมาะกับคนที่ยังไม่แน่ใจ', hard: 'เอ็นยุบน้อย คุมทิศทางง่าย แต่ต้องออกแรงเอง คนที่เจ็บข้อศอกควรเลี่ยง',
    },
    coach: {
      title: 'เรียนกับโค้ชมาร์ค<br>โค้ช ITF Level 1',
      body: 'Worradit Pathamarot หรือโค้ชมาร์ค เป็นทั้งโค้ชและนักเทนนิส ผ่านหลักสูตรโค้ชของสมาคมลอนเทนนิสแห่งประเทศไทยร่วมกับสหพันธ์เทนนิสนานาชาติ (ITF) ทุกคลาสเริ่มจากดูว่าคุณเล่นอย่างไร แล้วแก้ทีละจุดให้ตีได้แน่นขึ้น เร็วขึ้น และสนุกขึ้น',
      points: ['ITF Level 1 Coach', 'Certified LTAT/ITF Play & Stay Coach', 'หลักสูตร 80 ชั่วโมง ศูนย์พัฒนากีฬาเทนนิสแห่งชาติ นนทบุรี'],
      photo: 'โค้ชมาร์ค · Worradit Pathamarot', cert: 'ดูใบรับรอง ITF',
    },
    film: { title: 'ภาพจริงจากคอร์ตของเรา', sound: 'คลิปไม่มีเสียง' },
    programs: {
      title: 'คอร์สและราคา', note: 'ราคาตัวอย่าง รอโค้ชยืนยัน',
      unit: { hr: 'บาท/ชม.', person: 'บาท/คน', month: 'บาท/เดือน' },
      hours: 'ชม.', seats: 'ผู้เรียน', book: 'จองคอร์สนี้',
    },
    fame: {
      title: 'ผลงานลูกศิษย์',
      lead: 'ตัวแทนจากจังหวัดอุตรดิตถ์ ที่ฝึกซ้อมกับ On Court Tennis Club',
      quote: 'Play · Train · Grow — On Court, we build champions',
    },
    shop: {
      title: 'อุปกรณ์ครบ<br>ขึ้นเอ็นได้ที่คลับ',
      body: 'จำหน่ายไม้ ลูก กระเป๋า และอุปกรณ์เทนนิส พร้อมเครื่องขึ้นเอ็นในร้าน',
      rules: [['เคารพกติกา', 'Respect the rules'], ['เคารพคู่แข่ง', 'Respect your opponent'], ['ดูแลสนาม', 'Take care of the court'], ['สนุกกับเกม', 'Enjoy the game']],
      rulesTitle: 'กติกาของคลับ',
    },
    member: {
      title: 'สมาชิกคลับ', note: 'ราคาและสิทธิ์เป็นตัวอย่าง รอโค้ชยืนยัน',
      join: 'สมัคร',
    },
    points: {
      title: 'เล่นแล้วได้แต้ม<br>แลกของที่คลับ',
      how: [
        ['ทุก 10 บาท = 1 แต้ม', 'เมื่อโค้ชยืนยันการจองคอร์ตหรือคลาสเรียน'],
        ['สมัครสมาชิกรับ 50 แต้ม', 'ได้ทันทีเมื่อโค้ชอนุมัติ'],
        ['เลื่อนระดับ ได้แต้มเพิ่ม', 'Challenger +10% · Pro +20% · Champion +30%'],
      ],
      rewardsTitle: 'รางวัลที่แลกได้', pts: 'แต้ม',
      checkTitle: 'เช็กแต้มของคุณ', phone: 'เบอร์โทรที่ใช้จอง', check: 'เช็กแต้ม',
      balance: 'แต้มคงเหลือ', lifetime: 'สะสมทั้งหมด', tier: 'ระดับ', next: 'อีก {n} แต้ม ถึงระดับ {t}', maxTier: 'ระดับสูงสุดแล้ว',
      canRedeem: 'แลกได้', need: 'อีก {n}', history: 'ประวัติแต้ม', empty: 'ยังไม่มีแต้มสำหรับเบอร์นี้ จองคอร์ตหรือสมัครสมาชิกเพื่อเริ่มสะสม',
      redeemNote: 'แลกรางวัลที่เคาน์เตอร์ โค้ชจะหักแต้มให้', reasons: { booking: 'จองสำเร็จ', signup: 'ต้อนรับสมาชิกใหม่', redeem: 'แลกรางวัล', adjust: 'ปรับแต้ม', reverse: 'ยกเลิกการจอง' },
    },
    book: {
      title: 'จองคอร์ต จองเรียน<br>สมัครสมาชิก',
      tabCourt: 'จองคอร์ต', tabLesson: 'จองเรียน', tabMember: 'สมัครสมาชิก',
      date: 'เลือกวัน', time: 'เลือกเวลา', court: 'เลือกคอร์ต', program: 'เลือกคอร์ส', duration: 'ระยะเวลา',
      hr: 'ชม.', level: 'ระดับฝีมือ', name: 'ชื่อ-นามสกุล', phone: 'เบอร์โทร', line: 'LINE ID (ถ้ามี)', email: 'อีเมล', note: 'หมายเหตุถึงโค้ช',
      plan: 'แพ็กเกจสมาชิก', total: 'ยอดรวม', earn: 'แต้มที่จะได้',
      sum: { date: 'วันที่', time: 'เวลา', court: 'คอร์ต', program: 'คอร์ส', plan: 'แพ็กเกจ', name: 'ชื่อ' },
      submit: 'ยืนยันการจอง', submitMember: 'สมัครสมาชิก',
      taken: 'เต็ม', free: 'ว่าง', coachBusy: 'โค้ชไม่ว่าง', past: 'ผ่านแล้ว',
      pickSlot: 'เลือกเวลาที่ว่างก่อน', required: 'กรุณากรอกช่องนี้', phoneBad: 'เบอร์โทร 9–10 หลัก',
      conflict: 'ขออภัย เวลานี้เพิ่งถูกจองไป กรุณาเลือกเวลาใหม่',
      successTitle: 'รับคำขอจองแล้ว', successMember: 'รับใบสมัครแล้ว',
      successBody: 'สถานะ: รอโค้ชยืนยัน โค้ชจะติดต่อกลับทางโทรศัพท์หรือ LINE',
      earnNote: '+{n} แต้ม เข้าบัญชีเมื่อโค้ชยืนยัน',
      ref: 'รหัสการจอง', memberNo: 'เลขสมาชิก', payTitle: 'ชำระผ่าน PromptPay', payAtClub: 'ชำระที่คลับได้ในวันที่มาเล่น',
      again: 'จองเพิ่ม', close: 'ปิด', saving: 'กำลังบันทึก…',
      demoNote: 'โหมดทดลอง: ข้อมูลบันทึกไว้ในเบราว์เซอร์นี้เท่านั้น',
      priceNote: 'ราคาและกติกาแต้มเป็นค่าตัวอย่าง ยืนยันกับโค้ชก่อนชำระเงิน',
    },
    gallery: { title: 'ภาพจากคลับ' },
    faq: {
      title: 'คำถามที่พบบ่อย',
      items: [
        ['ไม่เคยเล่นเทนนิสเลย เรียนได้ไหม', 'ได้ครับ คลาสแรกโค้ชจะเริ่มตั้งแต่การจับไม้และการยืน เลือกระดับ "เพิ่งเริ่ม" ตอนจองได้เลย'],
        ['ต้องมีไม้เทนนิสเองไหม', 'ครั้งแรกไม่จำเป็น แจ้งในหมายเหตุตอนจองได้ หรือเลือกซื้อที่ Pro Shop ของคลับ'],
        ['ฝนตกเล่นได้ไหม', 'ได้ครับ สนามเป็นคอร์ตในร่ม เล่นได้ทุกสภาพอากาศ'],
        ['ยกเลิกหรือเลื่อนได้ไหม', 'แจ้งล่วงหน้าอย่างน้อย 24 ชั่วโมงทางโทรศัพท์หรือ LINE เพื่อเลื่อนได้ฟรี'],
        ['แต้มสะสมใช้อย่างไร', 'แต้มเข้าบัญชีตามเบอร์โทรที่ใช้จอง เมื่อโค้ชยืนยันการจอง เช็กแต้มได้ที่ส่วน "แต้มสะสม" และแลกรางวัลที่เคาน์เตอร์'],
      ],
    },
    contact: { title: 'โทรหรือทักมาได้เลย', map: 'แผนที่และรีวิว', ig: 'Instagram', fb: 'Facebook', call: 'โทรจองคอร์ต' },
    footer: { rights: 'สงวนลิขสิทธิ์', admin: 'สำหรับโค้ช', slogan: 'On Court, we grow together.' },
    weekdays: ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'],
    months: ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'],
  },
  en: {
    skip: 'Skip to main content',
    nav: { coach: 'Lessons', fame: 'Results', strings: 'Stringing', points: 'Points', times: 'Free times', menu: 'Menu', close: 'Close' },
    loader: 'Opening the court',
    hero: {
      lead: 'The only indoor court<br>in Uttaradit', cred: 'Lessons with Worradit Pathamarot, ITF Level 1 coach <span class="more">Trained on the 80-hour LTAT/ITF course</span>',
      ctaBook: 'See free times and book', ctaLesson: 'Book a lesson',
      call: 'Call', hint: 'Hit it again', soundOn: 'Sound on', soundOff: 'Sound off',
    },
    times: {
      title: 'The gaps between<br>the strings are free times',
      body: 'Tap the gap you want. Each day has two rows, Court 1 and Court 2. Dark gaps are taken.',
      bodyDay: 'Pick a day and a court, then tap a time.',
      grid: 'Free times', weekPick: 'Choose dates', pick: 'No time chosen yet',
      free: 'free', taken: 'taken', past: 'passed', wait: 'loading', baht: 'THB', sample: '(sample price)', book: 'Book this gap',
      demo: 'Demo mode: the dark gaps are examples', lesson: 'Want a lesson? Book the coach here',
      quickTitle: 'Book a court', hoursLabel: 'How many hours',
    },
    strings: {
      title: 'How tight should<br>your strings be?', body: 'Move the tension, then drop the ball. The bounce is exaggerated so you can see it.',
      label: 'String tension', unit: 'lb', drop: 'Drop the ball',
      soft: 'The bed sinks more and gives power for less effort. Direction is harder to control.', mid: 'A balance of power and control. A safe start if you are not sure.', hard: 'The bed sinks less, so direction is easier, but you supply the power. Avoid it with a sore elbow.',
    },
    coach: {
      title: 'Learn with Coach Mark,<br>ITF Level 1 coach',
      body: 'Worradit Pathamarot, known as Coach Mark, is both a coach and a player, certified through the Lawn Tennis Association of Thailand and the International Tennis Federation (ITF). Every session starts by watching how you play, then fixes one thing at a time so you hit cleaner, move faster and enjoy it more.',
      points: ['ITF Level 1 Coach', 'Certified LTAT/ITF Play & Stay Coach', '80-hour course, National Tennis Development Center, Nonthaburi'],
      photo: 'Coach Mark · Worradit Pathamarot', cert: 'View ITF certificate',
    },
    film: { title: 'Real footage from our court', sound: 'Clips are muted' },
    programs: {
      title: 'Lessons and prices', note: 'Sample prices, to be confirmed by the coach',
      unit: { hr: 'THB / hr', person: 'THB / person', month: 'THB / month' },
      hours: 'hr', seats: 'players', book: 'Book this program',
    },
    fame: {
      title: 'Our players’ results',
      lead: 'Representing Uttaradit province, training at On Court Tennis Club',
      quote: 'Play · Train · Grow — On Court, we build champions',
    },
    shop: {
      title: 'Gear up and<br>restring at the club',
      body: 'Rackets, balls, bags and accessories, plus an in-house stringing machine.',
      rules: [['Respect the rules', 'เคารพกติกา'], ['Respect your opponent', 'เคารพคู่แข่ง'], ['Take care of the court', 'ดูแลสนาม'], ['Enjoy the game', 'สนุกกับเกม']],
      rulesTitle: 'Club code',
    },
    member: {
      title: 'Club membership', note: 'Sample prices and benefits, to be confirmed by the coach',
      join: 'Join',
    },
    points: {
      title: 'Play, collect points,<br>redeem at the club',
      how: [
        ['1 point per 10 THB', 'Credited when the coach confirms your court or lesson booking'],
        ['50 points to join', 'Added as soon as the coach approves your membership'],
        ['Level up, earn faster', 'Challenger +10% · Pro +20% · Champion +30%'],
      ],
      rewardsTitle: 'Rewards', pts: 'pts',
      checkTitle: 'Check your points', phone: 'Phone used for booking', check: 'Check',
      balance: 'Points balance', lifetime: 'Lifetime earned', tier: 'Level', next: '{n} more points to {t}', maxTier: 'Top level reached',
      canRedeem: 'Available', need: '{n} to go', history: 'Points history', empty: 'No points for this number yet. Book a court or join the club to start earning.',
      redeemNote: 'Redeem at the counter and the coach will deduct your points', reasons: { booking: 'Booking confirmed', signup: 'Welcome bonus', redeem: 'Reward redeemed', adjust: 'Adjustment', reverse: 'Booking cancelled' },
    },
    book: {
      title: 'Book a court, a lesson<br>or join the club',
      tabCourt: 'Book a court', tabLesson: 'Book a lesson', tabMember: 'Join the club',
      date: 'Pick a day', time: 'Pick a time', court: 'Pick a court', program: 'Pick a program', duration: 'Duration',
      hr: 'hr', level: 'Your level', name: 'Full name', phone: 'Phone', line: 'LINE ID (optional)', email: 'Email', note: 'Note to the coach',
      plan: 'Membership plan', total: 'Total', earn: 'Points you earn',
      sum: { date: 'Date', time: 'Time', court: 'Court', program: 'Program', plan: 'Plan', name: 'Name' },
      submit: 'Confirm booking', submitMember: 'Join now',
      taken: 'Taken', free: 'Free', coachBusy: 'Coach busy', past: 'Passed',
      pickSlot: 'Pick a free time first', required: 'Please fill this in', phoneBad: 'Phone must be 9–10 digits',
      conflict: 'Sorry, that time was just booked. Please pick another.',
      successTitle: 'Booking request received', successMember: 'Application received',
      successBody: 'Status: awaiting coach confirmation. Mark will contact you by phone or LINE.',
      earnNote: '+{n} points once the coach confirms',
      ref: 'Booking code', memberNo: 'Member no.', payTitle: 'Pay with PromptPay', payAtClub: 'You can pay at the club on the day',
      again: 'Book another', close: 'Close', saving: 'Saving…',
      demoNote: 'Demo mode: data is stored in this browser only',
      priceNote: 'Prices and points rules are samples. Confirm with the coach before paying.',
    },
    gallery: { title: 'Club life' },
    faq: {
      title: 'FAQ',
      items: [
        ['I have never played. Can I join?', 'Yes. Your first session starts with grip and stance. Choose "Brand new" as your level when booking.'],
        ['Do I need my own racket?', 'Not for your first session. Add a note when booking, or pick one up at the club Pro Shop.'],
        ['Can I play when it rains?', 'Yes. Our courts are indoors, so you can play in any weather.'],
        ['Can I cancel or reschedule?', 'Let us know at least 24 hours ahead by phone or LINE to reschedule for free.'],
        ['How do points work?', 'Points go to the phone number you book with, once the coach confirms. Check them in the Points section and redeem at the counter.'],
      ],
    },
    contact: { title: 'Call or message us', map: 'Map and reviews', ig: 'Instagram', fb: 'Facebook', call: 'Call to book' },
    footer: { rights: 'All rights reserved', admin: 'Coach login', slogan: 'On Court, we grow together.' },
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  },
};
