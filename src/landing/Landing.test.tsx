import { render, screen, within } from '@testing-library/react'
import { Landing } from './Landing'

// jsdom reports prefers-reduced-motion (src/test/setup.ts), so the hero is the still here.
// The moving walkthrough and its pause control are tested in HeroDemo.test.tsx.
describe('landing page', () => {
  it('leads to the app at app/ from the header, the hero and the closing band', () => {
    render(<Landing />)
    const links = screen.getAllByRole('link', { name: /Open the app/ })
    expect(links).toHaveLength(3)
    for (const link of links) expect(link).toHaveAttribute('href', './app/')
  })

  it('says the outcome in the headline', () => {
    render(<Landing />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Know which Long Beach cart it goes in, and why')
  })

  it('shows the answered pizza box sample as a still under reduced motion, with no pause control', () => {
    render(<Landing />)
    const hero = screen.getByTestId('hero-product')
    expect(within(hero).getByText('Green organics cart')).toBeInTheDocument()
    expect(within(hero).getByText('Food-soiled paper (napkins, paper towels, pizza boxes)', { selector: 'h3' })).toBeInTheDocument()
    expect(within(hero).getAllByRole('link', { hidden: true, name: /Residential Organics \(Green Cart\) Collection/ }).length).toBeGreaterThan(0)
    expect(within(hero).queryByRole('button', { name: /walkthrough/ })).not.toBeInTheDocument()
  })

  it("names the City and the bundled sample wherever the product is shown", () => {
    const { container } = render(<Landing />)
    const frames = container.querySelectorAll('.frame')
    expect(frames.length).toBe(4)
    for (const frame of frames) {
      expect(frame).toHaveTextContent('Long Beach rules, bundled sample')
      expect(frame).toHaveTextContent(/63 City of Long Beach rules saved Nov 18, 2026/)
    }
  })

  it('keeps the live examples out of the tab order and describes each one for screen readers', () => {
    const { container } = render(<Landing />)
    for (const body of container.querySelectorAll('.frame__body')) expect(body).toHaveAttribute('inert')
    expect(screen.getByText(/Walkthrough of the app: "pizza box" is typed into the search and answered "Green organics cart"/)).toBeInTheDocument()
  })

  it('never repeats an id, though it shows four live results', () => {
    const { container } = render(<Landing />)
    const ids = [...container.querySelectorAll('[id]')].map((element) => element.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("answers the scenario with the app's own results", () => {
    render(<Landing />)
    const scenario = screen.getByRole('heading', { name: 'Collection night, one kitchen' }).parentElement
    expect(scenario).not.toBeNull()
    const rows = within(scenario as HTMLElement).getAllByRole('listitem')
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('Green organics cart'),
      expect.stringContaining('Blue recycling cart'),
      expect.stringContaining('Trash cart'),
      expect.stringContaining('Did you mean'),
    ])
  })
})
