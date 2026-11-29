import type { CSSProperties } from "react"
import styles from "./qrsa-attendance-result.module.css"

export type AttendanceReceipt = {
  id: string
  fullName: string
  college: string
  event: string
  session: string
  direction: "in" | "out"
  recordedAt: string
}

const timestamp = new Intl.DateTimeFormat("th-TH", {
  timeZone: "Asia/Bangkok",
  dateStyle: "medium",
  timeStyle: "short",
})

export function KhramCelebrate() {
  return (
    <div className={styles.cheer} aria-hidden="true">
      {[3, 1, 2].map(frame => (
        <img key={frame} alt="" width={360} height={360} draggable={false}
          src={`/qrsa/khram-cheer-${frame}.png`}
          className={`${styles.pose} ${styles[`frame${frame}`]}`} />
      ))}
      {[0, 1, 2].map(bubble => (
        <span key={bubble} className={styles.bubble}
          style={{ "--bubble": bubble } as CSSProperties} />
      ))}
    </div>
  )
}

export function AttendanceReceiptCard({
  receipt,
  outcome,
}: {
  receipt: AttendanceReceipt
  outcome: "created" | "already-recorded"
}) {
  const title = receipt.direction === "in" ? "เช็กเข้าแล้ว" : "เช็กออกแล้ว"
  const fields = [
    ["วิทยาลัย", receipt.college],
    ["งาน", receipt.event],
    ["รอบ", receipt.session],
  ]
  return (
    <article className={styles.card} lang="th">
      <header className={styles.header}>
        <p className={styles.eyebrow}>QRsa · หลักฐานเช็กชื่อ</p>
        <h2 className={styles.title}>
          <span className={styles.check} aria-hidden="true">✓</span>
          {title}
        </h2>
        {outcome === "already-recorded" &&
          <p className={styles.note}>รายการนี้บันทึกไว้แล้ว แสดงเวลาที่บันทึกเดิม</p>}
        <time className={styles.time} dateTime={receipt.recordedAt}>
          {timestamp.format(new Date(receipt.recordedAt))}
        </time>
      </header>
      <div className={styles.details}>
        <p className={styles.name}>{receipt.fullName}</p>
        <dl>{fields.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}</dl>
      </div>
    </article>
  )
}

export function QrsaAttendanceResult(props: Parameters<typeof AttendanceReceiptCard>[0]) {
  return (
    <div className={styles.result}>
      <AttendanceReceiptCard {...props} />
      {props.outcome === "created" && <KhramCelebrate key={props.receipt.id} />}
    </div>
  )
}
