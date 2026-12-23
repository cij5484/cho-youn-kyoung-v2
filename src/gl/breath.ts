/** Forty seconds of 지영희류 중중모리 as loudness, five values a second. Silent scenes breathe with it. */
const loud = "XfKE:6;TK>L86ENPQSVXWTLT`Z][mf[WDMYaNUXZNGGBJ7NHJAPQSVFm`[I@UTSUQTYOKCAG<HJJBVU[_gl_[MNIJHMNXIHB;EAIJH?YTZXcl^VCKL^RCBRIEOVABO@S@PYKGikQ@??GPR@JRFY[POSCUNS[Z^fldRIQSLFEPYRHKZH8ITNMT^^[bmcZ[mefc[`YRPWW"
/** 0 to 1, around and around. */
export function breath(seconds: number) {
  const at = (seconds * 5) % loud.length, i = Math.floor(at), of = (k: number) => (loud.charCodeAt(k % loud.length) - 48) / 61
  return of(i) + (of(i + 1) - of(i)) * (at - i)
}
