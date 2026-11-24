export type IconName =
  | 'home'
  | 'edit'
  | 'wallet'
  | 'menu'
  | 'plus'
  | 'refresh'
  | 'save'
  | 'export'
  | 'folder'

export const ICON_PATHS: Record<IconName, string> = {
  home: 'M3 11.5 12 4l9 7.5V21h-6v-6H9v6H3z',
  edit: 'M4 17.5 16.5 5a2.1 2.1 0 0 1 3 3L7 20.5H4zM14 7.5l3 3',
  wallet: 'M3 7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm0 3h15M16 14h2',
  menu: 'M4 6h16M4 12h16M4 18h16',
  plus: 'M12 5v14M5 12h14',
  refresh: 'M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6',
  save: 'M5 4h11l3 3v13H5zM8 4v6h8V4M8 20v-6h8v6',
  export: 'M12 15V4m0 0L8 8m4-4 4 4M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5',
  folder: 'M3 6h6l2 3h10v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
}
