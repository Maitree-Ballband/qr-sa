# QRsa — Design Brief & Graphic Plan
> ระบบเช็กชื่อ QR Code สำหรับงาน อวท. ภาคตะวันออก  
> วิทยาลัยเทคนิคสัตหีบ | สำหรับส่ง AI ออกแบบกราฟิกคอมโพแนนต์

---

## 🎨 Design System

| ค่า | รายละเอียด |
|-----|-----------|
| **Primary** | `#0D5964` (teal เข้ม) |
| **Secondary** | `#A8DED6` (teal อ่อน) |
| **Accent** | `#FFF2DA` (ครีม/ส้มอ่อน) |
| **BG** | `#F3FAFC` (ฟ้าซีดมาก) |
| **Text** | `#142F3A` (navy เข้ม) |
| **Subtext** | `#4A6B75` (teal เทา) |
| **Font** | Noto Sans Thai |
| **Radius** | rounded-2xl (16px) ถึง rounded-3xl (24px) |
| **Shadow** | soft teal shadow `rgba(13,89,100,0.08–0.16)` |

### Mascot — น้องคราม (เต่าทะเล สีเขียวมิ้นต์)
มี 10 states ใช้งานในระบบ:

| state | ใช้ที่ไหน | อารมณ์ |
|-------|----------|-------|
| `welcome` | หน้าแรก splash | ยืนยิ้มต้อนรับ |
| `home` / `peek` | Home, StaffQRDisplay | โผล่ครึ่งตัว ยิ้ม |
| `success` | สแกนสำเร็จ, Import สำเร็จ | ยกมือดีใจ |
| `duplicate` | สแกนซ้ำ | ยักไหล่ งงๆ |
| `expired` | QR หมดอายุ | ชี้นาฬิกา เศร้า |
| `help` | QR ผิด, Error | ชี้นิ้ว บอกทาง |
| `offline` | Network error | ถือสายสัญญาณขาด |
| `empty` | ไม่มีข้อมูล | มองซ้ายขวา |
| `link` | ตั้งค่าโปรไฟล์ | ถือโซ่เชื่อม |
| `expired` | QR หมดอายุ | นาฬิกาหมดเวลา |

---

## 📱 Layout Architecture

```
/ (root layout) — bare, no wrapper
├── (auth) layout  → max-w-md centered  → /setup
├── (user) layout  → max-w-md centered  → /home, /scan
├── (staff) layout → max-w-md centered  → /staff/**
└── (admin) layout → MOBILE-FIRST full-width → /admin/**
                     bottom nav แทน sidebar
```

> **⚠️ Admin ต้อง Mobile-first:** เปลี่ยนจาก sidebar desktop → bottom navigation bar mobile  
> เจ้าหน้าที่ใช้มือถือในงาน ไม่ได้นั่งหน้า desktop

---

## 👤 USER PAGES (ผู้เข้าร่วมงาน)

---

### หน้า 1 — Splash / Welcome (`/`)

**บริบท:** หน้าแรกที่ผู้ใช้เห็น ก่อน login  
**Flow:** App เปิด → Splash 1.8 วิ → fade out → โชว์ Welcome page → กด LOGIN LINE

**Elements ที่ต้องมี:**
- **Splash screen** (แสดง 1.8วิ แล้ว fade): ภาพเต็มจอ พื้นหลัง + artwork น้องคราม
- **Welcome page (หลัง splash):**
  - พื้นหลังเป็น landscape ชายหาด/ทะเลสีฟ้ามิ้นต์
  - โลโก้ "QRsa คิวอาสา" บนสุด
  - น้องครามท่า welcome ยืนกลางหน้า
  - ปุ่ม **"เข้าสู่ระบบด้วย LINE"** สีเขียว LINE ด้านล่าง ขนาดใหญ่ เต็มความกว้าง

**Assets ที่มีแล้ว:** `cover-background.png`, `cover-logo.png`, `cover-turtle.png`, `splash-background.png`, `splash-artwork-v2.png`  
**สถานะ:** ✅ **กราฟิกครบแล้ว — ไม่ต้องทำใหม่**

---

### หน้า 2 — Setup / ยืนยันตัวตน (`/setup`)

**บริบท:** แสดงเฉพาะผู้ใช้ที่ login LINE ครั้งแรก ยังไม่ได้ผูกรายชื่อ  
**Flow:** Login LINE สำเร็จ → redirect /setup → เลือกวิทยาลัย + กรอกรหัสนักศึกษา → submit → ไป /home

**Elements ที่ต้องมี:**
- Phone frame mock (border กลม มี status bar)
- พื้นหลังชายหาด: sand wave บริเวณกลางหน้า
- น้องครามท่า link/help ยืนบน sand wave
- Form ด้านล่าง: select วิทยาลัย + input รหัสนักศึกษา
- ปุ่ม "ยืนยัน" gradient teal
- คลื่นทะเลตกแต่งด้านล่างสุด

**Assets ที่มีแล้ว:** `setup-sand-wave.png`, `setup-turtle.png`, `setup-bottom-waves.png`  
**สถานะ:** ✅ **กราฟิกครบแล้ว — ไม่ต้องทำใหม่**

---

### หน้า 3 — Home (`/home`)

**บริบท:** หน้าหลักของ user ที่ login แล้ว ใช้งานทุกวัน  
**Flow:** เข้าแอปมา → เห็นหน้านี้ → กด scan หรือดูประวัติ

**Tabs:** หน้าหลัก | สแกน (raised) | ประวัติ

**Tab หน้าหลัก Elements:**
- **Header** พื้น teal `#0D5964`: โลโก้ซ้าย + "สวัสดี [ชื่อ]" + ชื่อวิทยาลัย + avatar
- **Scan Card** (overlap header ลงมา `-mt-8`): 
  - card สีขาว rounded-3xl shadow
  - น้องครามท่า home/peek ด้านซ้าย
  - ข้อความ "พร้อมเช็กชื่อแล้ว!" 
  - ปุ่ม "เปิดกล้องแสกน QR" สี teal เต็มความกว้าง
- **ล่าสุด**: list รายการเช็กชื่อ 3 รายการล่าสุด + ปุ่ม "ดูทั้งหมด"
- **Bottom Nav**: home icon | QR circle raised 48px | history icon

**Tab ประวัติ Elements:**
- List เต็มหน้า เรียงล่าสุดก่อน
- แต่ละ row: circle checkmark icon (teal) | ชื่อ session | ชื่องาน | เวลา
- Empty state: น้องครามท่า empty + "ยังไม่มีประวัติการเช็กชื่อ"

**States:**
- Loading: Skeleton สำหรับ header + card
- Error: น้องครามท่า offline + ปุ่มลองอีกครั้ง

**สถานะ:** ⚠️ **ต้องออกแบบ — ยังเป็น utility UI ทำงานได้แต่ไม่มี graphic ที่โดดเด่น**

**ต้องการ:**
- Scan Card design: ให้ดู premium น่ากด มี น้องคราม character ชัดเจน
- Bottom nav: ปุ่ม scan raised circle ที่ดูโดดเด่น
- Header: avatar + ชื่อผู้ใช้ styled อย่างสวยงาม

---

### หน้า 4 — Scan (`/scan`) — กำลังสแกน

**บริบท:** เปิดกล้อง scan QR code ที่หน้างาน  
**Flow:** กดปุ่มสแกน → เปิดกล้อง → เล็ง QR → ระบบตรวจสอบอัตโนมัติ

**Elements:**
- กล้อง video เต็มจอ (พื้นหลัง)
- Overlay มืด 4 ด้าน รอบ scan window
- **Scan window 256×256px**: 4 มุม bracket สีขาว, animated scan line สี cyan เคลื่อนขึ้น-ลง
- Back button บนซ้าย (rounded กระจก)
- Bottom: "เล็งกล้องไปที่ QR หน้างาน" + นาฬิกา realtime

**สถานะ:** ⚠️ **ต้องปรับ — scan frame functional แต่ bracket/overlay ยังดูเรียบ**

**ต้องการ:**
- Bracket corners ให้ดู sharper มีน้ำหนัก
- Scan line animation ให้ดู vibrant กว่านี้
- Bottom hint typography ให้ดูชัดบนพื้นมืด

---

### หน้า 5 — Scan Result สำเร็จ (`/scan` state: `confirmed`)

**บริบท:** หลังสแกน QR สำเร็จ แสดงผล "เช็กเข้าแล้ว"  
**ข้อมูลที่แสดง:** ชื่อสมาชิก + เวลาเช็กชื่อ

**Elements:**
- พื้นหลัง gradient ขาว-ฟ้าอ่อน ขอบ rounded
- **Checkmark icon** ใหญ่ วงกลมเขียว พร้อม sparkle
- "เช็กเข้าแล้ว" ตัวใหญ่ font bold
- **น้องครามท่า success** กลางหน้า ยกมือดีใจ
- **Name card**: icon คน | separator | ชื่อ + เวลา tabular-nums ใหญ่
- ปุ่ม "เสร็จสิ้น" gradient teal เต็มความกว้าง

**Assets ที่มีแล้ว:** `success-check.png`, `success-turtle.png`  
**สถานะ:** ✅ **กราฟิกครบแล้ว — ไม่ต้องทำใหม่**

---

### หน้า 6 — Scan Result ไม่สำเร็จ (`/scan` state: `expired` / `invalid`)

**บริบท:** QR หมดอายุ หรือ token ผิด  
**2 กรณี:**
- **expired**: QR หมดอายุ (Staff ยังไม่ refresh)
- **invalid/error**: token ผิดพลาด ไม่ตรง

**Elements ปัจจุบัน (ต้องยกระดับ):**
- Card กลางหน้า: น้องครามท่า expired/help + ข้อความ + ปุ่มสแกนใหม่

**สถานะ:** ⚠️ **ต้องออกแบบใหม่ให้เป็น full-page illustration**

**ต้องการ:**
- Full-page design (ไม่ใช่แค่ card กลางหน้า) เหมือน success state
- **Expired**: น้องครามท่า expired พื้นหลัง gradient ส้ม/เหลือง ข้อความ "QR หมดอายุ" + "รอให้ Staff รีเฟรชใหม่"
- **Invalid**: น้องครามท่า help พื้นหลัง neutral + ข้อความ "QR ไม่ถูกต้อง"
- ปุ่ม "สแกนใหม่" + ปุ่ม "กลับหน้าหลัก"

---

### หน้า 7 — Scan Result ซ้ำ (`/scan` state: `duplicate`)

**บริบท:** ผู้ใช้สแกนซ้ำ session เดิมที่เช็กชื่อไปแล้ว  
**ข้อความ:** "คุณเช็กชื่อ session นี้ไปแล้ว" + แสดงเวลาที่เช็กครั้งแรก

**สถานะ:** ⚠️ **ต้องออกแบบ full-page**

**ต้องการ:**
- Full-page design คล้าย success แต่ใช้โทนสีอื่น (น้ำเงิน/ม่วงอ่อน)
- น้องครามท่า duplicate งงๆ ยักไหล่
- "เช็กชื่อแล้ว" พร้อมเวลาครั้งแรก
- ปุ่ม "กลับหน้าหลัก"

---

## 🧑‍💼 STAFF PAGES (เจ้าหน้าที่ประจำสถานี)

Staff = เจ้าหน้าที่ที่นั่งอยู่ประจำสถานีลงทะเบียน  
ใช้มือถือหรือแท็บเล็ต **หันหน้าจอให้ผู้เข้าร่วมสแกน**

---

### หน้า 8 — Staff Home (`/staff`)

**บริบท:** Staff เข้าระบบมา เห็น list ของ session ที่ Admin เปิดไว้  
**Flow:** เปิดแอป → เห็น session ที่กำลังเปิด → กดเลือก → เลือกสถานี → เปิด QR

**Elements:**
- Header: โลโก้ + "QRsa Staff" + "หน้าแสดง QR Code"
- Section "Session ที่เปิดอยู่":
  - Card แต่ละ session: ชื่องาน | วันที่ | จำนวนเช็กชื่อ | QR interval
  - ปุ่ม "เปิด QR Code" สี teal
  - เมื่อกด: โชว์ picker เลือกสถานี 1–5
- ปุ่ม "+ เพิ่มผู้เข้าร่วมที่ไม่มีในระบบ" (walk-in) ด้านล่าง border dashed

**States:**
- Loading: Skeleton 2 card
- Empty: น้องครามท่า empty "ไม่มี Session ที่เปิดอยู่" (Admin ยังไม่เปิด)
- Error: น้องครามท่า offline + retry

**สถานะ:** ⚠️ **ต้องออกแบบให้ชัดเจน**

**ต้องการ:**
- Session card design ที่ดูชัดเจน สวยงาม ขนาด touch-friendly
- Station picker (1–5) ที่ดูเป็น bubble buttons ใหญ่ กดง่าย

---

### หน้า 9 — QR Display (`/staff/[sessionId]/station/[n]`)

**บริบท:** หน้าที่ **หันหน้าจอให้ผู้เข้าร่วมสแกน** QR หมุนทุก 30 วินาที  
**นี่คือหน้าที่ใช้เวลานานที่สุด Staff จะจอ lock ค้างไว้ทั้งวัน**

**Flow:** เลือก session+สถานี → เปิดหน้านี้ → QR หมุนอัตโนมัติ → แสดง count เช็กชื่อ → กด "ยืนยัน" เสร็จ session

**Elements:**
- Header เล็ก: ชื่องาน/session + ปุ่มปิด ✕
- **QR Code card** (ด้านซ้าย): QR image ขนาดใหญ่ บน card ขาว, countdown badge "00:18" + "QR อัปเดต"
- **น้องครามท่า home/peek** (ด้านขวา): มองไปที่ QR อยู่ animate เบาๆ
- Bottom strip: "ยืนยันรายชื่อ" + badge จำนวนคน + ปุ่ม "ยืนยัน"

**States:**
- Loading: Skeleton QR card
- Error fetch: น้องครามท่า offline + retry

**สถานะ:** ⚠️ **ต้องออกแบบให้ดูโปรกว่านี้**

**ต้องการ:**
- QR card ที่ดูชัด อ่านง่าย มี shadow และ border ชัดเจน
- Countdown badge ให้ดู vibrant (เปลี่ยนสีเมื่อใกล้หมด)
- น้องครามและ QR layout ให้ balance สวย
- Bottom ยืนยัน ให้ดูแยกชัดจาก QR zone

---

### หน้า 10 — Add Walk-in Member (`/staff/add-member`)

**บริบท:** เพิ่มผู้เข้าร่วมที่ไม่มีชื่อในระบบ (walk-in)  
**ใครใช้:** Staff เมื่อมีคนมาที่ไม่ได้ลงทะเบียนล่วงหน้า  
**Flow:** กรอก จังหวัด → วิทยาลัย → ชื่อ → ตำแหน่ง → submit → แสดงผลสำเร็จ

**Elements:**
- Header: back button + "เพิ่มผู้เข้าร่วม" + subtitle
- Result banner (success/error) พร้อม Khram
- Form: select จังหวัด → select วิทยาลัย → input ชื่อ → input ตำแหน่ง
- ปุ่ม "เพิ่มผู้เข้าร่วม" icon UserPlus
- Note box สีครีม: อธิบายว่าเพิ่มแล้วคนนั้น login LINE มาเลือกชื่อได้เลย

**สถานะ:** ❌ **Basic มาก — ต้องออกแบบทั้งหมด**

**ต้องการ:**
- Header graphic ที่มีน้องครามอยู่ด้วย
- Form inputs styled อย่างสม่ำเสมอ ใหญ่ กดง่าย
- Success banner ที่โดดเด่น น่าดู

---

## 🔐 ADMIN PAGES (ผู้ดูแลระบบ)

> **⚠️ MOBILE-FIRST:** Admin เปลี่ยนจาก Desktop Sidebar → Mobile Bottom Navigation  
> Layout: `max-w-md centered` + bottom nav (เหมือน User/Staff)  
> Bottom nav items: ภาพรวม | งาน | สมาชิก | นำเข้า | รายงาน

---

### Admin Shell (Layout ใหม่ — Mobile Bottom Nav)

**แทนที่ AdminShell sidebar ปัจจุบัน:**

```
┌─────────────────────────┐
│  [header หน้านั้นๆ]      │
│                         │
│  [content]              │
│                         │
├─────────────────────────┤
│ 📊  📅  👥  📤  📄    │  ← Bottom Nav 5 icon
│ภาพรวม งาน สมาชิก นำเข้า รายงาน│
└─────────────────────────┘
```

**Bottom nav design:**
- พื้น white `#FFFFFF` border-top teal อ่อน
- Active: icon สี primary `#0D5964` + label สี primary + dot indicator
- Inactive: icon สี `#9EB8BE` + label สี `#9EB8BE`
- ทุก icon min 48px tap target

---

### หน้า 11 — Admin Dashboard (`/admin`)

**บริบท:** ภาพรวมสรุปการเช็กชื่อ ดูตอนกำลังจัดงาน  
**ใครดู:** Admin คอย monitor สถานการณ์ real-time  
**Flow:** เปิดแอป → เห็นตัวเลข 4 cards + ตารางล่าสุด → กรองดู → กด export ถ้าต้องการ

**Elements:**
- **Page header** sticky: "สรุปการเช็กชื่อ" + ปุ่ม user icon
- **Filter bar**: วันที่ | วิทยาลัย | รอบ | ปุ่ม "พิมพ์รายงาน"
- **4 Stat Cards** (2×2 grid บนมือถือ):
  - ต้องเข้า: `#DDF6F5` teal | เช็กเข้า: `#DDF7EA` เขียว
  - มาสาย: `#FFF2D7` เหลือง | ยังไม่เช็กเข้า: `#FCE4DE` แดงอ่อน
  - แต่ละ card: icon + label + ตัวเลขใหญ่ bold
- **ตารางเช็กชื่อ**: ลำดับ | ชื่อ | วิทยาลัย | เวลา | สถานะ badge

**States:**
- Loading: Skeleton 4 cards + 6 rows
- Empty table: น้องครามท่า empty
- Error: น้องครามท่า offline

**สถานะ:** ✅ **ดีอยู่แล้ว — stat cards มีสีสัน แต่ต้องปรับ layout เป็น mobile (2×2 grid)**

---

### หน้า 12 — Admin Events (`/admin/events`)

**บริบท:** จัดการ Event และ Session ทั้งหมด  
**ใครใช้:** Admin ก่อนงาน สร้าง Event + Session, วันงานเปิด/ปิด QR  
**Flow:** ดู list event → กดสร้างใหม่ → กรอกชื่องาน/วันที่ → save → เห็น event card → กด "+ เพิ่ม Session" → กรอก session → toggle เปิด/ปิด QR

**Elements:**
- Header: "จัดการ Events" + ปุ่มสร้าง Event
- Form สร้าง Event (expand เมื่อกด): ชื่องาน | วันเริ่ม-สิ้นสุด | description
- **Event Card**: ชื่องาน + ช่วงวันที่
  - Sub-list Sessions: ชื่อ | วันที่ | จำนวนเช็ก | QR interval | toggle เปิด/ปิด
  - ปุ่ม "+ เพิ่ม Session" ด้านล่าง card
- Form สร้าง Session (expand): ชื่อ | วันที่ | เวลาเริ่ม-จบ | QR interval

**States:**
- Empty: น้องครามท่า empty + "กดสร้าง Event ใหม่"
- Loading: Skeleton 2 cards

**สถานะ:** ❌ **Basic — ต้องออกแบบ event card และ form ให้ดูดี**

**ต้องการ:**
- Event card ที่มี visual hierarchy ชัด (event name ใหญ่ sessions เป็น sub-list)
- Toggle switch ที่ดูชัดว่า เปิด/ปิด (สีต่างกันชัด)
- Form inputs ที่ grouped สวย

---

### หน้า 13 — Admin Members (`/admin/members`)

**บริบท:** จัดการรายชื่อผู้เข้าร่วมทั้งหมด  
**ใครใช้:** Admin ก่อนงาน นำเข้า/จัดการรายชื่อ, วันงานเพิ่ม walk-in  
**Flow:** กรองจังหวัด → กรองวิทยาลัย → ค้นหาชื่อ → ดูรายการ → แก้ไข/ลบ

**Elements:**
- Header: "จัดการสมาชิก" + subtitle
- Filters: select จังหวัด | select วิทยาลัย | input ค้นหา
- ปุ่ม "+ เพิ่มสมาชิก" + ปุ่ม "นำเข้า"
- **Member Card list**:
  - ชื่อ + badge (walk-in / ✓ลงทะเบียน) + ตำแหน่ง + วิทยาลัย
  - Edit icon | Delete icon (พร้อม inline confirm)
- Edit mode (inline): input ชื่อ + ตำแหน่ง + บันทึก/ยกเลิก

**States:**
- Loading: Skeleton 4 rows
- Empty: น้องครามท่า empty

**สถานะ:** ❌ **Basic — list ธรรมดา**

**ต้องการ:**
- Member row ที่ดูสวย touch-friendly
- Badge walk-in และ ลงทะเบียนแล้วที่ชัดเจน

---

### หน้า 14 — Admin Import (`/admin/import`)

**บริบท:** นำเข้ารายชื่อผู้เข้าร่วมจากไฟล์ Word (.docx)  
**ใครใช้:** Admin ก่อนงาน upload ไฟล์ตาราง Word จาก สอศ.  
**Flow:** กดเลือกไฟล์ .docx → ระบบ auto-detect จังหวัดจากชื่อไฟล์ → กรอก/ยืนยันจังหวัด → กด "นำเข้า" → แสดงผล

**รูปแบบไฟล์ที่รับ:**
- ไฟล์ .docx มีตารางรายชื่อ
- คอลัมน์: ที่ | ชื่อ-นามสกุล | ตำแหน่ง
- แต่ละตาราง = 1 วิทยาลัย (ชื่อวิทยาลัยอยู่ในแถวที่ 2)
- 1 ไฟล์ = 1 จังหวัด

**Elements:**
- Header: "นำเข้าข้อมูล"
- Result banner: สำเร็จ (Khram success + สถิติ จังหวัด/วิทยาลัย/เพิ่มใหม่/อัปเดต) หรือ Error
- **Upload area**: dashed border, Upload icon, "คลิกเพื่อเลือกไฟล์ / .docx เท่านั้น"
- เมื่อเลือกไฟล์แล้ว: แสดงชื่อไฟล์ + ขนาด
- Input จังหวัด (auto-fill จากชื่อไฟล์)
- ปุ่ม "นำเข้าข้อมูล"
- Instruction box สีครีม: อธิบายรูปแบบไฟล์

**States:**
- Uploading: spinner + "กำลังนำเข้า กรุณารอ..."

**สถานะ:** ⚠️ **ครึ่งทาง — upload area มีแล้ว แต่ต้องทำให้ดู engaging กว่านี้**

**ต้องการ:**
- Upload area ที่ดูชัดเจน มี illustration ไฟล์เอกสาร
- Progress state ที่ดู animated
- Result success ให้ดูชัดเจน น่าพอใจ

---

### หน้า 15 — Admin Reports (`/admin/reports`)

**บริบท:** ดึงข้อมูลเช็กชื่อพร้อม export Excel/PDF  
**ใครใช้:** Admin หลังงาน หรือระหว่างงาน ดูรายงานและส่งให้ผู้บริหาร  
**Flow:** เลือก Event → เลือก Session (optional) → เลือกช่วงวันที่ (optional) → กดค้นหา → ดูผล → export Excel หรือ PDF

**Elements:**
- Header: "รายงาน" + subtitle
- Filter card: event dropdown | session dropdown (conditional) | วันเริ่ม-สิ้นสุด | ปุ่มค้นหา
- Result area (after search):
  - ตัวเลข count ใหญ่ + ปุ่ม Excel + PDF
  - List รายการ: ลำดับ | ชื่อ+วิทยาลัย | session | เวลา
  - Empty: น้องครามท่า empty

**สถานะ:** ❌ **Basic — form + list ธรรมดา ไม่มี graphic**

**ต้องการ:**
- Filter section ที่ดูเรียบร้อย
- Export buttons ที่ดู premium (Excel สีเขียว, PDF สีแดง)
- Result summary card ที่ดู impactful (ตัวเลขใหญ่ + icon)

---

### หน้า 16 — Admin Session Detail (`/admin/sessions/[id]`)

**บริบท:** ดูรายละเอียดและ monitor การเช็กชื่อของ Session นั้นแบบ real-time  
**ใครใช้:** Admin ระหว่างงาน เปิดหน้านี้ค้างไว้ดู live feed  
**Feature พิเศษ:** **Supabase Realtime** — รายชื่อ update อัตโนมัติเมื่อมีคนสแกน ไม่ต้อง refresh!

**Flow:** กด session จากหน้า Events → เห็น header stats + ปุ่ม toggle + live list เรียงล่าสุดก่อน

**Elements:**
- Header: ชื่อ session + ชื่องาน + วันที่
- **Stats bar**: จำนวนเช็กแล้ว | QR interval | toggle เปิด/ปิด
- **Live list** (auto-append):
  - แต่ละ row: ลำดับ | ชื่อ+วิทยาลัย | เวลา | สถานี
  - Animation: row ใหม่ slide in จากด้านบน

**สถานะ:** ❌ **Basic — ต้องออกแบบ live indicator และ animation**

**ต้องการ:**
- **Live indicator**: badge "🔴 LIVE" หรือ pulse dot แดงที่ header
- Row animation เมื่อมีคนสแกนใหม่ (slide + highlight)
- Stats bar ที่ดูชัดเจน toggle ชัด

---

### หน้า 17 — Admin Users (`/admin/users`)

**บริบท:** จัดการสิทธิ์ user ทั้งหมด เปลี่ยน role User / Staff / Super Admin  
**ใครใช้:** Admin ก่อนงาน กำหนดว่าใครเป็น Staff  
**Flow:** ค้นหาชื่อ → เห็น user card พร้อม role ปัจจุบัน → กดเปลี่ยน role

**Elements:**
- Header: "จัดการ Users" + "กำหนดสิทธิ์ Staff และ Admin"
- Search input
- **User Card**: avatar LINE | ชื่อ | วิทยาลัย | role badge
  - Role selector: 3 ปุ่ม [User] [Staff] [Super Admin]
  - Active role: highlight สีตาม role
  - role colors: Super Admin = teal เข้ม, Staff = teal อ่อน, User = gray

**States:**
- Loading: Skeleton 4 cards
- Empty: (ไม่น่าเป็นไปได้ แต่ handle ได้)

**สถานะ:** ❌ **Basic — user card functional แต่ไม่มี graphic**

**ต้องการ:**
- User card ที่ดูสะอาด avatar ชัด
- Role badge ที่ดูชัดเจน สีต่างกัน
- Role selector buttons ที่ดู clear ว่า active อยู่ที่ไหน

---

## 📋 Priority Matrix — งานที่ต้องทำ

### 🔴 CRITICAL — ทำก่อน (User-facing, ใช้บ่อยที่สุด)

| # | หน้า | งาน | เหตุผล |
|---|------|-----|-------|
| 1 | Scan Error/Expired | Full-page illustration | User เห็นทุกครั้งที่ QR มีปัญหา |
| 2 | Scan Duplicate | Full-page illustration | User เห็นเมื่อสแกนซ้ำ |
| 3 | Home (`/home`) | ยกระดับ Scan Card + Bottom Nav | ใช้ทุกวัน หน้าหลัก |

### 🟡 IMPORTANT — ทำถัดไป (Staff ใช้งานจริง)

| # | หน้า | งาน | เหตุผล |
|---|------|-----|-------|
| 4 | QR Display | Full redesign QR card + layout | Staff ใช้ทั้งวัน |
| 5 | Staff Home | Session card + station picker | ใช้เปิดงาน |
| 6 | Add Walk-in | Header + form design | Staff เพิ่ม walk-in |

### 🟢 ADMIN MOBILE — ทำพร้อมกัน

| # | หน้า | งาน | Priority |
|---|------|-----|---------|
| 7 | AdminShell | เปลี่ยนเป็น Mobile Bottom Nav | Architecture change |
| 8 | Dashboard | ปรับ 4 cards เป็น 2×2 mobile | Layout |
| 9 | Events | Event+Session card design | Content |
| 10 | Members | Member row + filter design | Content |
| 11 | Import | Upload area illustration | UX |
| 12 | Reports | Filter + export buttons | UX |
| 13 | Session Detail | Live indicator + animation | Feature |
| 14 | Users | User card + role selector | Management |

---

## 🎯 Component Library ที่ใช้ร่วมกัน

### ที่มีแล้ว (ห้ามออกแบบใหม่ ให้ต่อยอด):
```
QrsaPanel      — entry animation wrapper (220ms ease-out)
QrsaButton     — tap scale 97% + ripple
QrsaSkeleton   — shimmer loading placeholder  
QrsaStatus     — busy spinner inline
Khram          — mascot น้องครามทุก state
```

### ที่ต้องสร้างใหม่:
```
AdminBottomNav      — mobile bottom nav 5 tabs (แทน sidebar)
ScanResultCard      — full-page result template (success/error/duplicate)
LiveBadge           — pulse dot + "LIVE" text indicator
StatCard            — colored stat card (mobile 2×2 layout)
QRCard              — QR display card with countdown badge
StationPicker       — 1–5 circle button grid
```

---

## 📐 Mobile Specs

| ค่า | Spec |
|-----|------|
| Max width | 390px (iPhone 14 Pro) |
| Min tap target | 48×48px ทุก interactive element |
| Bottom safe area | padding-bottom: env(safe-area-inset-bottom) |
| Font scale | 14px body, 16px input, 24-36px heading |
| Animation | 200–280ms ease-out, ไม่เกิน 300ms |

---

## 🚫 สิ่งที่ห้ามทำ

- ห้ามมี horizontal scroll บน mobile
- ห้าม tap target เล็กกว่า 44px
- ห้ามใช้ hover-only interactions
- Admin ห้ามใช้ sidebar อีกต่อไป → bottom nav
- ห้ามเปลี่ยนสี primary นอกจากที่ระบุใน Design System
- ห้ามเปลี่ยน state/behavior ของ Khram mascot

---

*Document version: 2026-11-28 | QRsa Design Brief v1.0*
