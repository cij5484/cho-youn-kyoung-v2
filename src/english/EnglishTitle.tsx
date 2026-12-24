import { Fragment } from 'react'

/** "Haegeum Sanjo – Ji Young-hee Ryu" may only turn the line after its dash, never inside a name. */
export function EnglishTitle({ children }: { children: string }) {
  return children.split(/(?<=–) /).map((part, index) => <Fragment key={part}>{index > 0 && ' '}<span style={{ whiteSpace: 'nowrap' }}>{part}</span></Fragment>)
}
