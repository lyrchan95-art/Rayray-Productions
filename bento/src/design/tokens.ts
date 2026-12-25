/** Single source for colour, radius, motion. The web shell turns these into CSS variables; a native shell can import them as is. */
export const color = {
  cream: '#FBF3E8', paper: '#FFFDF9', oat: '#F1E8DB', line: '#E6DACA',
  ink: '#1F1D1B', soft: '#6F675E',
  coral: '#F2564A', coralInk: '#B8322A', peach: '#FFD9C6', sage: '#D3E3BD', leaf: '#3F7D33', lilac: '#DCCBF2', butter: '#FFD66B', sky: '#4C8FE0',
} as const
export const macroColor = { protein: '#5BAE57', carbs: '#F2B632', fat: '#F58B8B', fiber: '#4C8FE0' } as const
export const spring = {
  settle: { type: 'spring', stiffness: 520, damping: 26, mass: 0.7 },
  sheet: { type: 'spring', stiffness: 420, damping: 40 },
} as const
export const TOUCH = 44
