import { initials } from '../../utils/format'

const AVATAR_COLORS = ['#e85d3f', '#0f766e', '#6d5dfc', '#b7791f', '#2b6cb0', '#9d174d']

export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const colorIndex =
    [...name].reduce((total, character) => total + character.charCodeAt(0), 0) %
    AVATAR_COLORS.length
  const color = AVATAR_COLORS[colorIndex]

  return (
    <span
      className={`avatar avatar-${size}`}
      style={{ backgroundColor: `${color}1a`, color }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}
