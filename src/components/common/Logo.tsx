type LogoProps = {
  collapsed?: boolean
}

export const Logo = ({ collapsed = false }: LogoProps) => {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-600 font-semibold leading-none text-white shadow-soft">
        S
      </span>
      {!collapsed ? (
        <span className="font-display text-xl font-semibold tracking-tight text-neutral-900">
          Synapse
        </span>
      ) : null}
    </div>
  )
}
