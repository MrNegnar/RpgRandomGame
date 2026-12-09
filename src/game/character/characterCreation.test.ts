import { afterEach, describe, expect, it, vi } from 'vitest'
import { Charactercreation } from './CharacterCreation.js'
import { CharacterClasses } from './tournamentRpgCharacter/characterClasses.js'
import { Races } from './tournamentRpgCharacter/Race.js'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Charactercreation defaults', () => {
  it('starts with an empty character that has no race or class', () => {
    const creation = new Charactercreation()

    const settings = creation.getCharacterSettings()

    expect(settings.name).toBe('')
    expect(settings.race).toBeUndefined()
    expect(settings.characterClass).toBeUndefined()
    expect(settings.armor).toBe(1)
    expect(settings.maxHealth).toBe(10)
  })
})

describe('Charactercreation setters', () => {
  it('stores the chosen name, race and class in the character settings', () => {
    const creation = new Charactercreation()

    creation.setName('Thomas')
    creation.setRace(Races.ELF)
    creation.setClass(CharacterClasses.MAGE)

    const settings = creation.getCharacterSettings()
    expect(settings.name).toBe('Thomas')
    expect(settings.race).toBe(Races.ELF)
    expect(settings.characterClass).toBe(CharacterClasses.MAGE)
  })
})

describe('Charactercreation createStats', () => {
  it('gives every stat the lowest possible value when all dice roll 1', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const creation = new Charactercreation()

    const stats = creation.createStats()

    expect(stats).toEqual({ strength: 3, dexterity: 3, constitution: 3, intelligence: 3, wisdom: 3 })
  })

  it('gives every stat the highest possible value when all dice roll 6', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.999)
    const creation = new Charactercreation()

    const stats = creation.createStats()

    expect(stats).toEqual({ strength: 18, dexterity: 18, constitution: 18, intelligence: 18, wisdom: 18 })
  })

  it('keeps every stat between 3 and 18 for random rolls', () => {
    const creation = new Charactercreation()

    for (let i = 0; i < 50; i++) {
      for (const value of Object.values(creation.createStats())) {
        expect(Number.isInteger(value)).toBe(true)
        expect(value).toBeGreaterThanOrEqual(3)
        expect(value).toBeLessThanOrEqual(18)
      }
    }
  })

  it('saves the rolled stats in the character settings', () => {
    const creation = new Charactercreation()

    const stats = creation.createStats()

    expect(creation.getCharacterSettings().stats).toEqual(stats)
  })

  it('replaces the old stats when stats are created again', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0)
    const creation = new Charactercreation()
    creation.createStats()

    random.mockReturnValue(0.999)
    creation.createStats()

    expect(creation.getCharacterSettings().stats.strength).toBe(18)
  })
})
