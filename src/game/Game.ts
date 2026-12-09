import { Player } from './character/tournamentRpgCharacter/Player.js'
import { Enemy } from './character/tournamentRpgCharacter/Enemy.js'
import { Character } from './character/tournamentRpgCharacter/Character.js'
import { EnemyObject } from './character/tournamentRpgCharacter/enemies.js'
import { SingleEliminationScheduler } from 'tournament-scheduler'
import { createTournamentRoster } from '../tournamentAdapter.js'
import {
  FightEncounterHandlerV02 as FightEncounterHandler,
  type ChoosePlayerActionV02 as ChoosePlayerAction,
} from 'rpg-fight-encounter'

import type { CharacterSettings } from './character/CharacterCreation.js'

/**
 * Represents the main game logic for managing players, enemies, and tournament participants.
 */
export class Game {
  private players: any[] = []
  private enemies: any[] = []
  private participants: any[] = []
  private champion: Character | undefined

  private roster: any
  private scheduler: SingleEliminationScheduler | undefined
  private totalRounds: number = 0
  private currentRound: any

  /**
   * Initializes a new instance of the Game class, setting up empty arrays for players, enemies, and participants.
   */
  constructor() {
    this.players = []
    this.enemies = []
    this.participants = []
  }

  /**
   * Returns an array copy of participants currently registered for the tournament.
   *
   * @returns The array of participants in the tournament.
   */
  public getParticipants(): any[] {
    return [...this.participants]
  }

  /**
   * Returns an array copy of players currently added to the game.
   *
   * @returns The array of players in the game.
   */
  public getPlayers(): any[] {
    return [...this.players]
  }

  /**
   * Returns an array copy of enemies currently added to the game.
   *
   * @returns The array of enemies in the game.
   */
  public getEnemies(): any[] {
    return [...this.enemies]
  }

  /**
   * Returns the winner of the tournament fight.
   *
   * @returns object - the winner of the tournament
   */
  public getChampion(): Character {
    if (this.champion == null || this.champion == undefined) {
      throw new Error('No champion found')
    }
    return this.champion
  }

  /**
   * Resets the participants, players, and enemies arrays to empty arrays.
   */
  public resetParticipants(): void {
    this.participants = []
    this.players = []
    this.enemies = []
  }

  /**
   * Creates an instance of the a character
   *
   * @param characterSettings - settings used for creating a character
   */
  public createPlayer(characterSettings: CharacterSettings): void {
    const player = new Player(characterSettings)
    this.addPlayer(player)
  }
  /**
   * Adds a player to the game.
   *
   * @param player The player to be added to the game.
   */
  private addPlayer(player: object): void {
    this.players.push(player)
  }

  /**
   * Creates enemy characters for the game based on the enemy settings.
   * Creates a single enemy character and adds it to the game.
   *
   * @param numberOfEnemies - How many enemies that will be created.
   */
  public createEnemy(numberOfEnemies: number): void {
    for (let i = 0; i < numberOfEnemies; i++) {
      const enemyNames = Object.keys(EnemyObject) as Array<keyof typeof EnemyObject>
      const name = enemyNames[Math.floor(Math.random() * enemyNames.length)]
      const enemy = new Enemy(EnemyObject[name])
      this.addEnemy(enemy)
    }
  }
  /**
   * Adds an enemy to the game.
   *
   * @param enemy The enemy to be added to the game.
   */
  private addEnemy(enemy: any): void {
    this.enemies.push(enemy)
  }

  /**
   * Prepares the tournament by combining all players and enemies into the participants array.
   */
  public prepareTournament(): void {
    this.participants = [...this.players, ...this.enemies]
    if (this.participants.length < 2) {
      throw new Error('Not enough characters to start the tournament')
    }

    this.roster = createTournamentRoster(this.participants)
    this.scheduler = new SingleEliminationScheduler()
    this.totalRounds = Math.ceil(Math.log2(this.participants.length))
    this.currentRound = this.scheduler.createFirstRound(this.roster.participants)
  }

  /**
   * Plays the entire tournament from start to finish.
   * Sets this.champion when complete.
   *
   * @param choosePlayerAction - Callback for player/enemy actions during fights.
   */
  public playTournament(choosePlayerAction: ChoosePlayerAction<Character, Character>) {
    const scheduler = this.scheduler
    if (!scheduler) {
      throw new Error('Tournament has not been prepared')
    }

    while (true) {
      // Den här loopen spelar alla matcher i den aktuella rundan.
      for (const match of this.currentRound.getMatches()) {
        const [winner, homeCharacter, awayCharacter] = this.playMatch(match, choosePlayerAction)
        this.matchResult(match, winner, homeCharacter, awayCharacter)
      }

      // All round in last match are played.
      if (this.currentRound.getNumber() === this.totalRounds) {
        break
      }

      // Schemaläggaren tar vinnarna och skapar nästa runda.
      this.currentRound = scheduler.createNextRound()
    }

    const finalMatch = this.currentRound.getMatches()[0]
    const championParticipant = finalMatch.getWinner()

    if (!championParticipant) {
      throw new Error('The final match has no winner')
    }
    const champion = this.roster.characterByParticipant.get(championParticipant)
    this.setChampion(champion)
  }

  /**
   * Goes through one match of the tournament.
   *
   * @param match the match that will be played.
   * @param choosePlayerAction - The action the current Character will do during a fight.
   * @returns The fighters and who the winner is.
   */
  private playMatch(
    match: any,
    choosePlayerAction: ChoosePlayerAction<Character, Character>
  ): [Character, Character, Character] {
    const homeParticipant = match.getHomeParticipant()
    const awayParticipant = match.getAwayParticipant()

    const homeCharacter = this.roster.characterByParticipant.get(homeParticipant)
    const awayCharacter = this.roster.characterByParticipant.get(awayParticipant)

    if (!homeCharacter || !awayCharacter) {
      throw new Error('Could not find both characters for this match')
    }

    // Fightmodulens valfunktion används av första sidan.
    // Flytta spelaren dit om hen annars är matchens bortadeltagare.
    let firstFighter = homeCharacter
    let secondFighter = awayCharacter

    if (awayCharacter instanceof Player && !(homeCharacter instanceof Player)) {
      firstFighter = awayCharacter
      secondFighter = homeCharacter
    }
    const fight = new FightEncounterHandler<Character, Character>([firstFighter], [secondFighter])

    const winner = fight.goThroughFullFight(choosePlayerAction)

    return [winner, homeCharacter, awayCharacter]
  }

  /**
   * Records the winner of a fight.
   *
   * @param match The fight that was played
   * @param winner The winner of the fight played.
   * @param homeCharacter - One of the characters from match played.
   * @param awayCharacter - One of the characters from match played.
   */
  private matchResult(match: any, winner: Character, homeCharacter: Character, awayCharacter: Character): void {
    if (winner === homeCharacter) {
      match.recordResult(1, 0)
    } else if (winner === awayCharacter) {
      match.recordResult(0, 1)
    } else {
      throw new Error('Fight returned a winner outside this match')
    }
  }

  /**
   * Setting a winner of the tournament
   *
   * @param champion - the winning character.
   */
  private setChampion(champion: Character): void {
    this.champion = champion
  }
}
