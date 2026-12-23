/** Direction changes need a deliberate distance, so scene snapping never flickers the header. */
export function createHeaderTuck(top = 80, distance = 24) {
  let anchor = 0, tucked = false
  return (y: number) => {
    if (y < top) { anchor = y; return tucked = false }
    if (tucked ? y > anchor : y < anchor) anchor = y
    else if (Math.abs(y - anchor) > distance) { tucked = !tucked; anchor = y }
    return tucked
  }
}
