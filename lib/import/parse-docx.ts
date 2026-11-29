export interface ParsedMember {
  seq_no: number
  full_name: string
  position: string
}

export interface ParsedCollege {
  province: string
  name: string
  members: ParsedMember[]
}

function getCells(row: string): string[] {
  return (row.match(/<td[^>]*>([\s\S]*?)<\/td>/g) ?? [])
    .map(td => td.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim())
}

export function parseDocxTables(html: string): ParsedCollege[] {
  const colleges: ParsedCollege[] = []
  const tableMatches = html.match(/<table>[\s\S]*?<\/table>/g) ?? []

  for (const tableHtml of tableMatches) {
    const rows = tableHtml.match(/<tr>[\s\S]*?<\/tr>/g) ?? []
    if (rows.length < 2) continue

    let province = ''
    let collegeName = ''
    let headerRowIdx = -1

    // Scan all rows to find: province, college, and column header row
    for (let i = 0; i < rows.length; i++) {
      const cells = getCells(rows[i] ?? '')
      const rowText = cells.join(' ')
      if (!rowText.trim()) continue

      // Detect province + college in same merged cell: "(จังหวัด X) วิทยาลัย Y [เลขประจำตัว...]"
      const pcMatch = rowText.match(/\(จังหวัด\s+([^)]+)\)\s+([^เ][^เ-๎]{3,}?)(?:\s+เลขประจำตัว|\s+ที่อยู่|$)/)
      if (pcMatch) {
        province = pcMatch[1].trim()
        collegeName = pcMatch[2].trim()
      } else {
        // Detect province only
        const pMatch = rowText.match(/\(จังหวัด\s+([^)]+)\)/)
        if (pMatch && !province) province = pMatch[1].trim()

        // College name: short row (1–2 cells) not matching known non-college patterns
        if (!collegeName && cells.length <= 2) {
          const t = rowText.trim()
          const isNonCollege =
            t.includes('แบบลงทะเบียน') || t.includes('งานประชุม') ||
            t.includes('เลขประจำตัว') || t.includes('ที่อยู่') ||
            t.includes('ระหว่างวัน') || t.includes('ณ ') ||
            /^\d/.test(t) || t.length < 5
          if (!isNonCollege && province) {
            // Strip province pattern if present in same cell
            collegeName = t.replace(/\(จังหวัด[^)]+\)\s*/, '').trim()
          }
        }
      }

      // Find data column header row: ≥3 separate cells, contains "ชื่อ" and "ตำแหน่ง"
      if (headerRowIdx < 0 && cells.length >= 3) {
        const joined = cells.join('')
        if (joined.includes('ชื่อ') && joined.includes('ตำแหน่ง')) {
          headerRowIdx = i
        }
      }
    }

    // Fallback: old format — first row has "ชื่อ", second row is college name
    if (headerRowIdx < 0) {
      for (let i = 0; i < rows.length; i++) {
        const cells = getCells(rows[i] ?? '')
        if (cells.join('').includes('ชื่อ')) {
          headerRowIdx = i
          if (!collegeName) {
            const nextCells = getCells(rows[i + 1] ?? '')
            collegeName = nextCells[0]?.trim() ?? ''
          }
          break
        }
      }
    }

    if (headerRowIdx < 0 || !collegeName) continue

    // Parse data rows (after column header)
    const members: ParsedMember[] = []
    for (let i = headerRowIdx + 1; i < rows.length; i++) {
      const cells = getCells(rows[i] ?? '')
      if (!cells.length) continue

      // Skip footer note rows
      if (cells[0] === 'หมายเหตุ' || (cells.length === 1 && !cells[0].match(/^\d/))) continue

      const seqNo = parseInt(cells[0] ?? '')
      if (isNaN(seqNo) || seqNo < 1) continue

      const fullName = (cells[1] ?? '').replace(/\s+/g, ' ').trim()
      const position = (cells[2] ?? '').trim()
      if (fullName.length > 2) {
        members.push({ seq_no: seqNo, full_name: fullName, position })
      }
    }

    if (members.length > 0) {
      colleges.push({ province: province || 'ไม่ระบุ', name: collegeName, members })
    }
  }

  return colleges
}

