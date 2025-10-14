export type NavItem = {
  label: string
  to: string
  external?: boolean
}

export const primaryNavigation: NavItem[] = [
  {
    label: 'Home',
    to: '/',
  },
  {
    label: 'Workspace',
    to: '/workspace',
  },
  {
    label: 'Demos',
    to: '/demos',
  },
  {
    label: 'Preferences',
    to: '/preferences',
  },
]

export const secondaryNavigation: NavItem[] = [
  {
    label: 'Requirements',
    to: '/spec/requirements.md',
    external: true,
  },
  {
    label: 'Design',
    to: '/spec/design.md',
    external: true,
  },
  {
    label: 'Tasks',
    to: '/spec/tasks.md',
    external: true,
  },
]
