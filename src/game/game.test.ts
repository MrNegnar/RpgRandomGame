import { afterEach, describe, expect, it, vi } from 'vitest'
import { Game } from './Game.js'
import { Player } from './character/tournamentRpgCharacter/Player.js'
import { Enemy } from './character/tournamentRpgCharacter/Enemy.js'
import { EnemyObject } from './character/tournamentRpgCharacter/enemies.js'
import { CharacterClasses } from './character/tournamentRpgCharacter/characterClasses.js'
import { Races } from './character/tournamentRpgCharacter/Race.js'
import type { Character } from './character/tournamentRpgCharacter/Character.js'
import type { CharacterSettings } from './character/CharacterCreation.js'
import type { ChoosePlayerActionV02 as ChoosePlayerAction } from 'rpg-fight-encounter'

function createSettings(overrides: Partial<CharacterSettings> = {}): CharacterSettings {
  return {
    name: 'Test Player',
    characterClass: CharacterClasses.FIGHTER,
    race: Races.HUMAN,
    armor: 1,
    stats: { strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10 },
    maxHealth: 10,
    ...overrides,
  }
}

const attackFirstOpponent: ChoosePlayerAction<Character, Character> = (_character, _allies, opponents) => ({
  type: 'attack',
  target: opponents[0],
})

const skipTurn: ChoosePlayerAction<Character, Character> = () => ({ type: 'skipTurn' })

// Every die roll becomes its highest value (d20 = 20, d4 = 4) and the last enemy type (Troll) is picked.
function mockMaxRolls(): void {
  vi.spyOn(Math, 'random').mockReturnValue(0.999)
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Game creating characters', () => {
  it('creates a player from the character settings', () => {
    const game = new Game()

    game.createPlayer(createSettings())

    const [player] = game.getPlayers()
    expect(game.getPlayers()).toHaveLength(1)
    expect(player).toBeInstanceOf(Player)
    expect(player.getName()).toBe('Test Player')
    expect(player.getRace()).toBe(Races.HUMAN)
    expect(player.getClass()).toBe(CharacterClasses.FIGHTER)
  })

  it('creates the requested number of enemies', () => {
    const game = new Game()

    game.createEnemy(3)

    expect(game.getEnemies()).toHaveLength(3)
    for (const enemy of game.getEnemies()) {
      expect(enemy).toBeInstanceOf(Enemy)
      expect(Object.keys(EnemyObject)).toContain(enemy.getName())
    }
  })

  it('creates no enemies when asked for zero', () => {
    const game = new Game()

    game.createEnemy(0)

    expect(game.getEnemies()).toEqual([])
  })

  it('picks the enemy type from the random roll', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const game = new Game()

    game.createEnemy(2)

    expect(game.getEnemies().map((enemy) => enemy.getName())).toEqual(['Goblin', 'Goblin'])
  })
})

describe('Game getters and reset', () => {
  it('returns copies of its player, enemy and participant arrays', () => {
    const game = new Game()
    game.createPlayer(createSettings())
    game.createEnemy(1)
    game.prepareTournament()

    game.getPlayers().pop()
    game.getEnemies().pop()
    game.getParticipants().pop()

    expect(game.getPlayers()).toHaveLength(1)
    expect(game.getEnemies()).toHaveLength(1)
    expect(game.getParticipants()).toHaveLength(2)
  })

  it('clears players, enemies and participants when reset', () => {
    const game = new Game()
    game.createPlayer(createSettings())
    game.createEnemy(1)
    game.prepareTournament()

    game.resetParticipants()

    expect(game.getPlayers()).toEqual([])
    expect(game.getEnemies()).toEqual([])
    expect(game.getParticipants()).toEqual([])
  })

  it('throws when asking for a champion before a tournament has been played', () => {
    const game = new Game()

    expect(() => game.getChampion()).toThrow('No champion found')
  })
})

describe('Game prepareTournament', () => {
  it('registers all players and enemies as participants', () => {
    const game = new Game()
    game.createPlayer(createSettings())
    game.createEnemy(3)

    game.prepareTournament()

    expect(game.getParticipants()).toEqual([...game.getPlayers(), ...game.getEnemies()])
  })

  it('throws when there are fewer than two characters', () => {
    const game = new Game()
    game.createPlayer(createSettings())

    expect(() => game.prepareTournament()).toThrow('Not enough characters to start the tournament')
  })
})

describe('Game playTournament', () => {
  it('throws when the tournament has not been prepared', () => {
    const game = new Game()

    expect(() => game.playTournament(attackFirstOpponent)).toThrow('Tournament has not been prepared')
  })

  it('makes the enemy champion when the player loses the only match', () => {
    mockMaxRolls()
    const game = new Game()
    game.createPlayer(createSettings())
    game.createEnemy(1)
    game.prepareTournament()

    game.playTournament(skipTurn)

    expect(game.getChampion()).toBe(game.getEnemies()[0])
    expect(game.getChampion().getName()).toBe('Troll')
  })

  it('makes the player champion when the player wins every match', () => {
    mockMaxRolls()
    const game = new Game()
    game.createPlayer(
      createSettings({
        stats: { strength: 20, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10 },
        maxHealth: 200,
      })
    )
    game.createEnemy(3)
    game.prepareTournament()

    game.playTournament(attackFirstOpponent)

    expect(game.getChampion()).toBe(game.getPlayers()[0])
  })
})
