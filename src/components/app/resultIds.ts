import { createContext, useContext } from 'react'

// The ids that tie a result's headings to its regions. The app shows one result and uses the plain ids;
// the landing page shows several live results at once and gives each its own prefix, so no id appears
// twice on a page.
export const ResultIdPrefix = createContext('')

export function useResultId(): (name: string) => string {
  const prefix = useContext(ResultIdPrefix)
  return (name) => `${prefix}${name}`
}
