type LogoProps = {
  collapsed?: boolean
}

export const Logo = ({ collapsed = false }: LogoProps) => {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-600 font-semibold leading-none text-white shadow-soft dark:shadow-[0_20px_40px_-24px_rgba(15,23,42,0.75)]">
        S
      </span>
      {!collapsed ? (
        <span className="font-display text-xl font-semibold tracking-tight text-neutral-900 transition dark:text-neutral-100">
          Synapse
        </span>
      ) : null}
    </div>
  )
}
