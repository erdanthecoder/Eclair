export function Logo({ size = 34 }: { size?: number }) {
  return <img src="/logo.svg" width={size} height={size} alt="" />
}
export function Brand({ light }: { light?: boolean }) {
  return <><Logo /><span>Revis<span style={{ color: light ? '#c7d2fe' : 'var(--primary)' }}>Edu</span></span></>
}
