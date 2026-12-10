import { act, fireEvent, render, screen, within } from '@testing-library/react'

// This file runs with motion allowed: the setup's matchMedia reports reduced motion, so it is replaced
// before the walkthrough is imported (the motion library reads the preference once).
beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false, media: query, onchange: null,
      addEventListener: () => undefined, removeEventListener: () => undefined,
      addListener: () => undefined, removeListener: () => undefined, dispatchEvent: () => false,
    }),
  })
})

// Each step of the walkthrough is scheduled after the previous one renders, so time moves in small steps.
function advance(ms: number) {
  for (let elapsed = 0; elapsed < ms; elapsed += 10) act(() => { vi.advanceTimersByTime(10) })
}

async function renderDemo() {
  const { HeroDemo } = await import('./HeroDemo')
  render(<HeroDemo />)
  return screen.getByTestId('hero-product')
}

describe('hero walkthrough', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('types the pizza box sample and answers it with the green organics cart, then starts again', async () => {
    const hero = await renderDemo()
    expect(within(hero).queryByText('Green organics cart')).not.toBeInTheDocument()
    advance(1000 + 120 * 3 + 60)
    expect(hero.querySelector('.demo__typed')?.textContent).toBe('pizz')
    advance(120 * 6 + 700)
    expect(hero.querySelector('[data-state="answered"]')).not.toBeNull()
    expect(within(hero).getByRole('heading', { hidden: true, level: 3 })).toHaveTextContent('Food-soiled paper (napkins, paper towels, pizza boxes)')
    advance(7500)
    expect(hero.querySelector('[data-state="typing"]')).not.toBeNull()
  })

  it('stops where it is when paused and goes on when played', async () => {
    const hero = await renderDemo()
    advance(1000 + 120 * 2)
    fireEvent.click(within(hero).getByRole('button', { name: 'Pause the walkthrough' }))
    const pausedAt = hero.querySelector('.demo__typed')?.textContent
    advance(60_000)
    expect(hero.querySelector('.demo__typed')?.textContent).toBe(pausedAt)
    const play = within(hero).getByRole('button', { name: 'Play the walkthrough' })
    // The label says what the button does next; a pressed state as well would read "Play, pressed".
    expect(play).not.toHaveAttribute('aria-pressed')
    fireEvent.click(play)
    advance(120)
    expect(hero.querySelector('.demo__typed')?.textContent).not.toBe(pausedAt)
  })
})
