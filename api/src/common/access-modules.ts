export const ACCESS_MODULES = [
  'raydar.home',
  'raydar.library',
  'raydar.trends',
  'raydar.tv',
  'raydar.admin',
] as const

export type AccessModule = (typeof ACCESS_MODULES)[number]

type AccessModuleDefinition = {
  key: AccessModule
  label: string
  primaryPath: string
  matchers: string[]
}

export const ACCESS_MODULE_DEFINITIONS: readonly AccessModuleDefinition[] = [
  {
    key: 'raydar.home',
    label: 'Content Raydar',
    primaryPath: '/raydar',
    matchers: ['/raydar'],
  },
  {
    key: 'raydar.library',
    label: 'Content Library',
    primaryPath: '/content',
    matchers: ['/content'],
  },
  {
    key: 'raydar.trends',
    label: 'Genre Trends',
    primaryPath: '/trends',
    matchers: ['/trends'],
  },
  {
    key: 'raydar.tv',
    label: 'TV Mode',
    primaryPath: '/tv',
    matchers: ['/tv'],
  },
  {
    key: 'raydar.admin',
    label: 'Admin',
    primaryPath: '/admin',
    matchers: ['/admin'],
  },
] as const

const accessModuleMap = new Map(
  ACCESS_MODULE_DEFINITIONS.map((definition) => [definition.key, definition]),
)

export function isAccessModule(value: string): value is AccessModule {
  return accessModuleMap.has(value as AccessModule)
}

export function normalizeAllowedModules(modules: string[]): AccessModule[] {
  return Array.from(new Set(modules.filter(isAccessModule)))
}

export function getModulePrimaryPath(module: AccessModule): string {
  return accessModuleMap.get(module)?.primaryPath ?? '/raydar'
}

export function getModuleFromPath(pathname: string): AccessModule | null {
  for (const definition of ACCESS_MODULE_DEFINITIONS) {
    if (
      definition.matchers.some(
        (matcher) => pathname === matcher || pathname.startsWith(`${matcher}/`),
      )
    ) {
      return definition.key
    }
  }

  return null
}
