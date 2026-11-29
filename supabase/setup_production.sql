-- =============================================================================
-- QRsa Production Setup Script
-- รันใน Supabase SQL Editor ทีละ STEP — อ่าน comment ก่อนรันแต่ละส่วน
-- =============================================================================

-- =============================================================================
-- STEP 1: ตรวจสอบข้อมูลปัจจุบันก่อนลบ (READ ONLY — รันก่อนเสมอ)
-- =============================================================================

-- ดูว่ามี province อะไรบ้าง
SELECT id, name FROM provinces ORDER BY name;

-- ดูว่า ballband อยู่ใน college ไหน
SELECT
  u.display_name,
  u.line_id,
  u.role,
  m.full_name,
  m.position,
  c.name  AS college,
  p.name  AS province
FROM users u
JOIN pre_registered_members m ON m.user_id = u.id
JOIN colleges c ON c.id = m.college_id
JOIN provinces p ON p.id = c.province_id
WHERE u.display_name ILIKE '%ball%' OR u.line_id ILIKE '%ball%';

-- ดูข้อมูลทดสอบที่น่าสงสัย (province ชื่ออังกฤษ)
SELECT p.name AS province, COUNT(c.id) AS colleges, COUNT(m.id) AS members
FROM provinces p
LEFT JOIN colleges c ON c.province_id = p.id
LEFT JOIN pre_registered_members m ON m.college_id = c.id
GROUP BY p.name
ORDER BY p.name;

-- ดูว่ามี attendance ใน test colleges ไหม (ก่อนลบ)
SELECT p.name AS province, COUNT(a.id) AS attendance_count
FROM provinces p
JOIN colleges c ON c.province_id = p.id
JOIN pre_registered_members m ON m.college_id = c.id
JOIN attendance a ON a.member_id = m.id
WHERE p.name NOT SIMILAR TO '%[ก-๙]%'   -- province ที่ไม่มีตัวอักษรไทยเลย (น่าจะเป็น test)
GROUP BY p.name;


-- =============================================================================
-- STEP 2: สร้าง province ชลบุรี และ college วิทยาลัยเทคนิคสัตหีบ (ถ้ายังไม่มี)
-- =============================================================================

-- สร้าง province ชลบุรี (ถ้ามีแล้วจะ skip)
INSERT INTO provinces (name)
VALUES ('ชลบุรี')
ON CONFLICT (name) DO NOTHING;

-- สร้าง college วิทยาลัยเทคนิคสัตหีบ ใต้ ชลบุรี (ถ้ามีแล้วจะ skip)
INSERT INTO colleges (province_id, name)
SELECT p.id, 'วิทยาลัยเทคนิคสัตหีบ'
FROM provinces p
WHERE p.name = 'ชลบุรี'
ON CONFLICT (province_id, name) DO NOTHING;

-- ตรวจสอบ
SELECT c.id, c.name AS college, p.name AS province
FROM colleges c
JOIN provinces p ON p.id = c.province_id
WHERE p.name = 'ชลบุรี';


-- =============================================================================
-- STEP 3: ย้าย ballband ไปที่วิทยาลัยเทคนิคสัตหีบ
-- (ใส่ display_name หรือ line_id จริงของ ballband ตรง <<BALLBAND_LINE_ID>>)
-- =============================================================================

-- หา user id ของ ballband ก่อน
SELECT id, display_name, line_id FROM users
WHERE display_name ILIKE '%ball%' OR line_id ILIKE '%ball%';

-- ย้าย college ของ member record ที่ผูกกับ ballband
UPDATE pre_registered_members
SET college_id = (
  SELECT c.id FROM colleges c
  JOIN provinces p ON p.id = c.province_id
  WHERE c.name = 'วิทยาลัยเทคนิคสัตหีบ'
    AND p.name = 'ชลบุรี'
  LIMIT 1
)
WHERE user_id = (
  -- แทน <<BALLBAND_LINE_ID>> ด้วย line_id จริงของ ballband เช่น 'U1234567890abcdef'
  SELECT id FROM users WHERE line_id = '<<BALLBAND_LINE_ID>>'
);

-- ถ้าไม่มี member record ให้สร้างใหม่:
-- INSERT INTO pre_registered_members (college_id, full_name, position, user_id, is_walk_in)
-- SELECT c.id, 'ชื่อจริงของคุณ', 'ตำแหน่ง', u.id, false
-- FROM colleges c
-- JOIN provinces p ON p.id = c.province_id
-- JOIN users u ON u.line_id = '<<BALLBAND_LINE_ID>>'
-- WHERE c.name = 'วิทยาลัยเทคนิคสัตหีบ' AND p.name = 'ชลบุรี';


-- =============================================================================
-- STEP 4: ลบข้อมูลทดสอบ — province ที่ชื่ออังกฤษ
-- !! อ่านผลจาก STEP 1 ก่อน !! ถ้ามี attendance จริงอยู่ใต้ province นี้ห้ามลบ
-- =============================================================================

-- ดู province ที่จะลบอีกครั้ง
SELECT p.id, p.name, COUNT(c.id) AS college_count
FROM provinces p
LEFT JOIN colleges c ON c.province_id = p.id
WHERE p.name = 'Chonburi'   -- เปลี่ยนชื่อถ้าต่างกัน
GROUP BY p.id, p.name;

-- ลบ (cascade จะลบ colleges + members ใต้ province นี้ด้วย)
-- !! uncomment บรรทัดนี้เมื่อพร้อม !!
-- DELETE FROM provinces WHERE name = 'Chonburi';


-- =============================================================================
-- STEP 5: สร้างวิทยาลัย Texas + 20 member records (unlinked — ไม่ผูก LINE)
-- =============================================================================

-- สร้าง college วิทยาลัย Texas ใน ชลบุรี
INSERT INTO colleges (province_id, name)
SELECT p.id, 'วิทยาลัย Texas'
FROM provinces p
WHERE p.name = 'ชลบุรี'
ON CONFLICT (province_id, name) DO NOTHING;

-- สร้าง 20 students (unlinked — รอให้ผู้ทดสอบ Login LINE แล้วมา claim)
INSERT INTO pre_registered_members (college_id, seq_no, full_name, position, is_walk_in)
SELECT
  c.id,
  s.num,
  'นักศึกษา Texas ' || LPAD(s.num::text, 2, '0'),
  'นักศึกษาทดสอบ',
  false
FROM colleges c
JOIN provinces p ON p.id = c.province_id
CROSS JOIN generate_series(1, 20) AS s(num)
WHERE c.name = 'วิทยาลัย Texas'
  AND p.name = 'ชลบุรี'
ON CONFLICT (college_id, full_name) DO NOTHING;

-- ตรวจสอบ
SELECT m.seq_no, m.full_name, m.position, m.user_id IS NOT NULL AS is_linked
FROM pre_registered_members m
JOIN colleges c ON c.id = m.college_id
WHERE c.name = 'วิทยาลัย Texas'
ORDER BY m.seq_no;


-- =============================================================================
-- STEP 6: ตรวจสอบสุดท้าย
-- =============================================================================

-- สรุปข้อมูลทั้งหมดหลัง setup
SELECT
  p.name  AS province,
  c.name  AS college,
  COUNT(m.id) AS total_members,
  COUNT(m.user_id) AS linked_users,
  COUNT(m.id) - COUNT(m.user_id) AS unlinked
FROM provinces p
JOIN colleges c ON c.province_id = p.id
LEFT JOIN pre_registered_members m ON m.college_id = c.id
GROUP BY p.name, c.name
ORDER BY p.name, c.name;
