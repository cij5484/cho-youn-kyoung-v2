/** Korean calendar day; a recital stays current through its own date. */
export const isPastEvent = (date: string, now = new Date()) =>
  date < now.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
