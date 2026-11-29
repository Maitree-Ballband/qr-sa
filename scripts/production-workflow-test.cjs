/* eslint-disable @typescript-eslint/no-require-imports */
const crypto = require('node:crypto')
const { performance } = require('node:perf_hooks')
const { createClient } = require('@supabase/supabase-js')
require('dotenv').config({ path: '.env.local' })

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000'
const SESSION_SECRET = process.env.SESSION_SECRET || process.env.QR_TOKEN_SECRET
const QR_SECRET = process.env.QR_TOKEN_SECRET
const RUN_ID = `e2e_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`
const USER_COUNT = 300
const REQUEST_TIMEOUT_MS = 120_000

if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('Supabase test credentials are missing')
}
if (!SESSION_SECRET || SESSION_SECRET.length < 32 || !QR_SECRET) {
  throw new Error('SESSION_SECRET/QR_TOKEN_SECRET is not configured safely')
}

const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
)

const created = {
  userIds: [],
  memberIds: [],
  eventId: null,
  sessionId: null,
  collegeId: null,
  provinceId: null,
}
let originalSettings = null
const results = []

function percentile(values, ratio) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * ratio))] || 0
}

function record(name, pass, details = {}) {
  results.push({ name, pass, ...details })
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`, details)
  if (!pass) throw new Error(`${name}: ${JSON.stringify(details)}`)
}

async function insertMany(table, rows, chunkSize = 100) {
  const inserted = []
  for (let index = 0; index < rows.length; index += chunkSize) {
    const { data, error } = await db.from(table).insert(rows.slice(index, index + chunkSize)).select()
    if (error) throw new Error(`${table} insert failed: ${error.message}`)
    inserted.push(...data)
  }
  return inserted
}

function createSignedSession(userId) {
  const now = Math.floor(Date.now() / 1000)
  const sessionId = crypto.randomUUID()
  const payload = { sub: userId, iat: now, exp: now + 60 * 60 * 12, jti: sessionId }
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url')
  return {
    cookie: `qrsa_session=${body}.${signature}`,
    row: {
      id: sessionId,
      user_id: userId,
      expires_at: new Date(payload.exp * 1000).toISOString(),
    },
  }
}

function createExpiredQrToken(sessionId, stationId = '1') {
  const exp = Math.floor(Date.now() / 1000) - 5
  const payload = `${sessionId}:${stationId}:${exp}`
  const signature = crypto.createHmac('sha256', QR_SECRET).update(payload).digest('hex').slice(0, 32)
  return `${payload}.${signature}`
}

async function request(path, { method = 'GET', cookie, body, origin = BASE_URL, redirect = 'follow' } = {}) {
  const started = performance.now()
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    redirect,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: {
      ...(cookie ? { cookie } : {}),
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(origin ? { origin } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  return { status: response.status, data, ms: performance.now() - started, location: response.headers.get('location') }
}

async function cleanup() {
  console.log('CLEANUP starting', RUN_ID)
  if (originalSettings) {
    await db.from('app_settings').upsert(originalSettings)
  }
  if (created.eventId) {
    await db.from('events').delete().eq('id', created.eventId)
  }
  if (created.memberIds.length) {
    for (let index = 0; index < created.memberIds.length; index += 100) {
      await db.from('pre_registered_members').delete().in('id', created.memberIds.slice(index, index + 100))
    }
  }
  if (created.userIds.length) {
    for (let index = 0; index < created.userIds.length; index += 100) {
      await db.from('audit_logs').delete().in('actor_user_id', created.userIds.slice(index, index + 100))
    }
    for (let index = 0; index < created.userIds.length; index += 100) {
      await db.from('users').delete().in('id', created.userIds.slice(index, index + 100))
    }
  }
  await db.from('audit_logs').delete().contains('details', { test_run: RUN_ID })
  if (created.collegeId) await db.from('colleges').delete().eq('id', created.collegeId)
  if (created.provinceId) await db.from('provinces').delete().eq('id', created.provinceId)
  console.log('CLEANUP finished')
}

async function main() {
  console.log(`RUN ${RUN_ID}: ${USER_COUNT} concurrent users against ${BASE_URL}`)

  const { data: settings, error: settingsError } = await db.from('app_settings').select('*').eq('id', 'default').single()
  if (settingsError) throw settingsError
  originalSettings = settings

  const baseUsers = await insertMany('users', [
    { line_id: `${RUN_ID}_admin`, display_name: `${RUN_ID} Admin`, role: 'super_admin' },
    { line_id: `${RUN_ID}_staff`, display_name: `${RUN_ID} Staff`, role: 'staff' },
    { line_id: `${RUN_ID}_staff2`, display_name: `${RUN_ID} Staff 2`, role: 'staff' },
  ])
  const [admin, staff, staff2] = baseUsers
  created.userIds.push(...baseUsers.map(user => user.id))

  const participants = await insertMany(
    'users',
    Array.from({ length: USER_COUNT + 2 }, (_, index) => ({
      line_id: `${RUN_ID}_user_${String(index + 1).padStart(3, '0')}`,
      display_name: `${RUN_ID} User ${index + 1}`,
      role: 'user',
    })),
  )
  created.userIds.push(...participants.map(user => user.id))

  const allSessionOwners = [admin, staff, staff2, ...participants]
  const signed = allSessionOwners.map(user => ({ user, ...createSignedSession(user.id) }))
  await insertMany('user_sessions', signed.map(item => item.row))
  const authFor = userId => signed.find(item => item.user.id === userId).cookie
  const adminCookie = authFor(admin.id)
  const staffCookie = authFor(staff.id)
  const staff2Cookie = authFor(staff2.id)

  let response = await request('/api/admin/settings', { cookie: adminCookie })
  record('admin can read settings', response.status === 200)
  response = await request('/api/admin/settings', { method: 'PATCH', cookie: adminCookie, body: { default_qr_interval_seconds: 14, timezone: 'Asia/Bangkok' } })
  record('settings reject QR interval below 15 seconds', response.status === 400, { status: response.status })
  response = await request('/api/admin/settings', { method: 'PATCH', cookie: adminCookie, body: { default_qr_interval_seconds: 30, timezone: 'Asia/Bangkok' } })
  record('admin can update settings', response.status === 200, { status: response.status })

  response = await request('/api/colleges', {
    method: 'POST', cookie: staffCookie,
    body: { province_name: `${RUN_ID} Province`, name: `${RUN_ID} College` },
  })
  record('staff can create a missing college/province for walk-in', response.status === 201, { status: response.status })
  created.collegeId = response.data.id
  const { data: college } = await db.from('colleges').select('province_id').eq('id', created.collegeId).single()
  created.provinceId = college.province_id

  const memberRows = participants.slice(0, USER_COUNT - 1).map((user, index) => ({
    college_id: created.collegeId,
    seq_no: index + 1,
    full_name: `${RUN_ID} Member ${String(index + 1).padStart(3, '0')}`,
    position: 'Load test participant',
    user_id: user.id,
    is_walk_in: false,
  }))
  const members = await insertMany('pre_registered_members', memberRows)
  created.memberIds.push(...members.map(member => member.id))

  response = await request('/api/members', {
    method: 'POST', cookie: staffCookie,
    body: { college_id: created.collegeId, name_prefix: 'นาย', full_name: `${RUN_ID} Walk In`, position: 'Walk-in participant' },
  })
  record('staff can add walk-in participant', response.status === 201, { status: response.status })
  const walkInMember = response.data
  created.memberIds.push(walkInMember.id)

  const walkInUser = participants[USER_COUNT - 1]
  response = await request('/api/setup', { method: 'POST', cookie: authFor(walkInUser.id), body: { member_id: walkInMember.id } })
  record('walk-in user can link LINE account to the new record', response.status === 200, { status: response.status })

  response = await request('/api/members', {
    method: 'POST', cookie: staffCookie,
    body: { college_id: created.collegeId, name_prefix: 'นาย', full_name: `${RUN_ID} Walk In`, position: 'duplicate' },
  })
  record('duplicate walk-in name is rejected', response.status === 409, { status: response.status })

  const raceMemberResult = await db.from('pre_registered_members').insert({
    college_id: created.collegeId,
    full_name: `${RUN_ID} Setup Race`,
    position: 'Setup race',
    is_walk_in: true,
  }).select().single()
  if (raceMemberResult.error) throw raceMemberResult.error
  created.memberIds.push(raceMemberResult.data.id)
  const setupRace = await Promise.all(participants.slice(USER_COUNT, USER_COUNT + 2).map(user =>
    request('/api/setup', { method: 'POST', cookie: authFor(user.id), body: { member_id: raceMemberResult.data.id } })
  ))
  record('only one account wins concurrent member linking',
    setupRace.filter(item => item.status === 200).length === 1 && setupRace.filter(item => item.status === 409).length === 1,
    { statuses: setupRace.map(item => item.status) })

  response = await request('/api/admin/events', {
    method: 'POST', cookie: adminCookie,
    body: { title: `${RUN_ID} Event`, description: `Production workflow test ${RUN_ID}`, date_start: '2026-11-29', date_end: '2026-11-29' },
  })
  record('admin creates event through API', response.status === 201, { status: response.status })
  created.eventId = response.data.id

  response = await request('/api/admin/sessions', {
    method: 'POST', cookie: adminCookie,
    body: { event_id: created.eventId, title: `${RUN_ID} Morning`, date: '2026-11-29', start_time: '08:00', end_time: '12:00', qr_interval_seconds: 30 },
  })
  record('admin creates check-in session with QR settings', response.status === 201, { status: response.status })
  created.sessionId = response.data.id

  response = await request(`/api/sessions/${created.sessionId}`, { method: 'PATCH', cookie: adminCookie, body: { is_active: true } })
  record('admin opens session', response.status === 200 && response.data.is_active === true, { status: response.status, data: response.data })

  const forbiddenChecks = await Promise.all([
    request('/api/admin/stats', { cookie: authFor(participants[0].id) }),
    request('/api/admin/stats', { cookie: staffCookie }),
    request('/api/qr', { method: 'POST', cookie: authFor(participants[0].id), body: { session_id: created.sessionId, station_id: '1' } }),
    request('/api/attendance', { method: 'POST', cookie: staffCookie, body: { token: 'invalid' } }),
    request('/api/admin/events', { method: 'POST', cookie: adminCookie, origin: 'https://evil.example', body: { title: 'CSRF', date_start: '2026-11-29', date_end: '2026-11-29' } }),
    request('/api/admin/stats'),
  ])
  record('role boundaries, CSRF and anonymous access are enforced',
    JSON.stringify(forbiddenChecks.map(item => item.status)) === JSON.stringify([403, 403, 403, 403, 403, 401]),
    { statuses: forbiddenChecks.map(item => item.status) })

  response = await request('/api/staff/stations', { method: 'POST', cookie: staffCookie, body: { action: 'claim', session_id: created.sessionId, station_number: 20 } })
  record('station 20 shown by Staff UI is accepted by API', response.status === 200, { status: response.status })
  await request('/api/staff/stations', { method: 'POST', cookie: staffCookie, body: { action: 'release', session_id: created.sessionId, station_number: 20 } })

  response = await request('/api/staff/stations', { method: 'POST', cookie: staffCookie, body: { action: 'claim', session_id: created.sessionId, station_number: 1 } })
  record('staff claims station 1', response.status === 200, { status: response.status })
  response = await request('/api/staff/stations', { method: 'POST', cookie: adminCookie, body: { action: 'claim', session_id: created.sessionId, station_number: 2 } })
  record('admin claims station 2', response.status === 200, { status: response.status })
  response = await request('/api/staff/stations', { method: 'POST', cookie: staff2Cookie, body: { action: 'claim', session_id: created.sessionId, station_number: 1 } })
  record('second staff cannot take an occupied station', response.status === 409, { status: response.status })
  response = await request('/api/qr', { method: 'POST', cookie: staff2Cookie, body: { session_id: created.sessionId, station_id: '3' } })
  record('account without station claim cannot generate QR', response.status === 409, { status: response.status })

  const staffQr1 = await request('/api/qr', { method: 'POST', cookie: staffCookie, body: { session_id: created.sessionId, station_id: '1' } })
  await new Promise(resolve => setTimeout(resolve, 1100))
  const staffQr2 = await request('/api/qr', { method: 'POST', cookie: staffCookie, body: { session_id: created.sessionId, station_id: '1' } })
  const adminQr = await request('/api/qr', { method: 'POST', cookie: adminCookie, body: { session_id: created.sessionId, station_id: '2' } })
  record('staff and admin generate live QR codes', [staffQr1.status, staffQr2.status, adminQr.status].every(status => status === 200))
  record('QR rotation creates a new code', staffQr1.data.token !== staffQr2.data.token)

  const loadUsers = participants.slice(0, USER_COUNT)
  const started = performance.now()
  const scanResponses = await Promise.all(loadUsers.map((user, index) => {
    const token = index < 25 ? staffQr1.data.token : index < 150 ? staffQr2.data.token : adminQr.data.token
    return request('/api/attendance', { method: 'POST', cookie: authFor(user.id), body: { token } })
  }))
  const elapsedMs = performance.now() - started
  const confirmed = scanResponses.filter(item => item.status === 200 && item.data?.status === 'confirmed')
  const latencies = scanResponses.map(item => item.ms)
  record('300 users scan concurrently without request loss', confirmed.length === USER_COUNT, {
    confirmed: confirmed.length,
    failed: USER_COUNT - confirmed.length,
    wall_ms: Math.round(elapsedMs),
    p50_ms: Math.round(percentile(latencies, 0.50)),
    p95_ms: Math.round(percentile(latencies, 0.95)),
    max_ms: Math.round(Math.max(...latencies)),
    statuses: [...new Set(scanResponses.map(item => `${item.status}:${item.data?.status || 'none'}`))],
  })

  const { count: dbAttendanceCount, error: attendanceCountError } = await db
    .from('attendance').select('id', { count: 'exact', head: true }).eq('session_id', created.sessionId).eq('status', 'confirmed')
  if (attendanceCountError) throw attendanceCountError
  record('database contains exactly 300 confirmed rows', dbAttendanceCount === USER_COUNT, { count: dbAttendanceCount })

  const [station1Count, station2Count, adminAttendance, report, totalCount] = await Promise.all([
    request(`/api/sessions/${created.sessionId}?count=attendance&station_id=1`, { cookie: staffCookie }),
    request(`/api/sessions/${created.sessionId}?count=attendance&station_id=2`, { cookie: adminCookie }),
    request(`/api/admin/attendance?session_id=${created.sessionId}`, { cookie: adminCookie }),
    request(`/api/admin/reports?session_id=${created.sessionId}`, { cookie: adminCookie }),
    request(`/api/sessions/${created.sessionId}?count=attendance`, { cookie: adminCookie }),
  ])
  record('station and total counters reconcile',
    station1Count.data.count === 150 && station2Count.data.count === 150 && totalCount.data.count === USER_COUNT,
    { station1: station1Count.data.count, station2: station2Count.data.count, total: totalCount.data.count })
  record('admin live list returns all 300 rows', adminAttendance.status === 200 && adminAttendance.data.length === USER_COUNT, { rows: adminAttendance.data?.length })
  record('admin report returns all 300 rows', report.status === 200 && report.data.length === USER_COUNT, { rows: report.data?.length })

  const duplicateResponses = await Promise.all(loadUsers.slice(0, 20).map(user =>
    request('/api/attendance', { method: 'POST', cookie: authFor(user.id), body: { token: staffQr2.data.token } })
  ))
  record('repeat scans are idempotent duplicates', duplicateResponses.every(item => item.status === 200 && item.data?.status === 'duplicate'))
  const { count: afterDuplicateCount } = await db.from('attendance').select('id', { count: 'exact', head: true }).eq('session_id', created.sessionId)
  record('duplicate scans do not create extra rows', afterDuplicateCount === USER_COUNT, { count: afterDuplicateCount })

  const history = await request('/api/attendance/history', { cookie: authFor(loadUsers[0].id) })
  record('user history shows the confirmed check-in', history.status === 200 && history.data.length === 1)

  const expired = await request('/api/attendance', {
    method: 'POST', cookie: authFor(loadUsers[0].id), body: { token: createExpiredQrToken(created.sessionId) },
  })
  const invalid = await request('/api/attendance', {
    method: 'POST', cookie: authFor(loadUsers[0].id), body: { token: 'not-a-valid-qr' },
  })
  record('expired and malformed QR codes are rejected', expired.status === 400 && expired.data?.status === 'expired' && invalid.status === 400 && invalid.data?.status === 'invalid_token', {
    expired: `${expired.status}:${expired.data?.status}`,
    invalid: `${invalid.status}:${invalid.data?.status}`,
  })

  response = await request(`/api/sessions/${created.sessionId}`, { method: 'PATCH', cookie: adminCookie, body: { is_active: false } })
  record('admin closes session', response.status === 200 && response.data.is_active === false)
  const closedScan = await request('/api/attendance', { method: 'POST', cookie: authFor(loadUsers[0].id), body: { token: staffQr2.data.token } })
  const closedQr = await request('/api/qr', { method: 'POST', cookie: staffCookie, body: { session_id: created.sessionId, station_id: '1' } })
  record('closed session rejects scans and new QR generation', closedScan.status === 400 && closedScan.data?.status === 'session_closed' && closedQr.status === 400, {
    scan: `${closedScan.status}:${closedScan.data?.status}`, qr: closedQr.status,
  })

  response = await request('/api/staff/stations', { method: 'POST', cookie: staffCookie, body: { action: 'release', session_id: created.sessionId, station_number: 1 } })
  record('staff releases station', response.status === 200)

  const selfDemote = await request(`/api/admin/users/${admin.id}`, { method: 'PATCH', cookie: adminCookie, body: { role: 'user' } })
  record('admin cannot accidentally remove own admin role', selfDemote.status === 400, { status: selfDemote.status })
  const roleChange = await request(`/api/admin/users/${staff2.id}`, { method: 'PATCH', cookie: adminCookie, body: { role: 'user' } })
  const revoked = await request('/api/sessions/active', { cookie: staff2Cookie })
  record('role change revokes existing session immediately', roleChange.status === 200 && revoked.status === 401, { change: roleChange.status, old_session: revoked.status })

  const [adminPage, staffPage, userAdminPage] = await Promise.all([
    request('/admin', { cookie: adminCookie, redirect: 'manual', origin: null }),
    request('/staff', { cookie: staffCookie, redirect: 'manual', origin: null }),
    request('/admin', { cookie: authFor(loadUsers[0].id), redirect: 'manual', origin: null }),
  ])
  record('page guards admit correct roles and redirect user away from admin',
    adminPage.status === 200 && staffPage.status === 200 && [307, 308].includes(userAdminPage.status),
    { admin: adminPage.status, staff: staffPage.status, user_admin: userAdminPage.status, redirect: userAdminPage.location })

  const stats = await request('/api/admin/stats', { cookie: adminCookie })
  const membersList = await request(`/api/admin/members?college_id=${created.collegeId}`, { cookie: adminCookie })
  record('admin dashboard remains available after load', stats.status === 200 && typeof stats.data?.total_checked === 'number')
  record('admin member page can retrieve the complete 300-person college', membersList.status === 200 && membersList.data.length === USER_COUNT + 1, { rows: membersList.data?.length })

  console.log('SUMMARY', JSON.stringify({ run_id: RUN_ID, passed: results.filter(item => item.pass).length, total: results.length }, null, 2))
}

main()
  .catch(error => {
    console.error('TEST_RUN_FAILED', error.stack || error.message)
    process.exitCode = 1
  })
  .finally(cleanup)
