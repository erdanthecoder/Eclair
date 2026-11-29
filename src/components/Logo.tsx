export function Logo({ size = 36 }: { size?: number }) {
  return <img className="logo-img" src={`${import.meta.env.BASE_URL}logo.svg`} width={size} height={size} alt="" />
}
export function Brand({ light, size = 36 }: { light?: boolean; size?: number }) {
  return <><Logo size={size} /><span className={`wordmark ${light ? 'light' : ''}`}>Scient<em>io</em></span></>
}
