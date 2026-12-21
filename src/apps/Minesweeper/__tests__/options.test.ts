import { describe, expect, it } from 'vitest'
import { clampCustomParams, paramsOf, parseOptions } from '../components/options'

describe('options du Démineur', () => {
      it('retrouve la dernière difficulté', () => {
            const options = parseOptions({ difficulty: 'expert', colorEnabled: false })
            expect(paramsOf(options)).toEqual({ rows: 16, cols: 30, mines: 99 })
            expect(options.colorEnabled).toBe(false)
            expect(options.marksEnabled).toBe(true)
      })

      it('ignore un contenu illisible', () => {
            expect(parseOptions(null)).toEqual(parseOptions({}))
            expect(paramsOf(parseOptions({ difficulty: 'impossible' }))).toEqual({ rows: 9, cols: 9, mines: 10 })
            expect(paramsOf(parseOptions({ difficulty: 'custom', customParams: { rows: 'x' } })).rows).toBe(9)
      })

      it('ramène un plateau personnalisé dans les limites', () => {
            expect(clampCustomParams({ rows: 500, cols: 2, mines: 9999 })).toEqual({ rows: 24, cols: 9, mines: 184 })
      })
})
