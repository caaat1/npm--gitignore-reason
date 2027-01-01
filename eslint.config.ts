import type { Linter } from 'eslint'
import {
  type Project,
  buildLayerList,
  buildProject,
  pluginNNamespace,
} from '@fibber/eslint-config-taut'

import packageJson from './package.json' with { type: 'json' }

const taut: Project = buildProject({
  decision: [],
  layer: buildLayerList({ engines: packageJson.engines.node }),
})

const config: Linter.Config[] = [
  {
    ignores: [
      'dist/',
      'stats/general/data/',
      'stats/general/graph/',
      'stats/general/latest.md',
    ],
  },
  ...taut.config,
  {
    name: 'gitignore-reason/bin',
    settings: {
      [pluginNNamespace]: {
        convertPath: [
          {
            exclude: ['src/**/*.test.ts'],
            include: ['src/**/*.ts'],
            replace: [String.raw`^src/(.+)\.ts$`, 'dist/$1.js'],
          },
        ],
      },
    },
  },
]

export { taut }
export default config
