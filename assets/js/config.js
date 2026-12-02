/* =========================================================
 * ตั้งค่าระบบ — แก้ไขเฉพาะไฟล์นี้ไฟล์เดียว
 * ========================================================= */
window.APP_CONFIG = {
  // URL ของ Google Apps Script Web App (ได้จากขั้นตอน Deploy ในคู่มือ)
  // ถ้าเว้นว่างไว้ ระบบจะทำงานแบบ "โหมดทดลอง" (ไม่บันทึกข้อมูลจริง)
  API_URL: 'https://script.google.com/macros/s/AKfycbxWv0sdua-yeQFReF0XDQsUuiW_iE-Ww-0t8MCK9BFPZSmm8wDflwlgcekfG-GkF6j-/exec',

  ORG_NAME: 'สหกรณ์อิสลามอิบนูเอาฟ จำกัด',
  HOTLINE: '074-799003',
  WEBSITE: 'https://www.ibnuauf.net',
  FACEBOOK: 'https://www.facebook.com/Ibnucare', // ใส่ลิงก์เพจ Facebook "สหกรณ์อิสลามอิบนูเอาฟ จำกัด IBNU CARE" เช่น https://www.facebook.com/xxxx
  OFFICE_HOURS: 'วันอาทิตย์–พฤหัสบดี 08:30–16:00 น.',
  DEFAULT_PROVINCE: 'สตูล',

  BRANCHES: [
    { name: 'เมืองสตูล', phone: '093-7805151' },
    { name: 'ฉลุง', phone: '086-4893570' },
    { name: 'ละงู', phone: '074-733072' },
    { name: 'มะนัง', phone: '064-0342963' },
    { name: 'ท่าแพ', phone: '088-780616' },
    { name: 'ทุ่งหว้า', phone: '074-789893' },
    { name: 'ควนกาหลง', phone: '091-8468128' },
    { name: 'โมบาย (หน่วยบริการเคลื่อนที่)', phone: '084-848285' }
  ]
};
