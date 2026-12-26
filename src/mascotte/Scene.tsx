import { Component, lazy, Suspense, useState, type ComponentProps, type ReactNode } from 'react'
import { Portrait } from '../ui/base.tsx'
import { Fond } from './Fond.tsx'

const Vue3D = lazy(() => import('./Vue3D.tsx'))

class Filet extends Component<{ onErreur: () => void; children: ReactNode }, { tombe: boolean }> {
  override state = { tombe: false }
  static getDerivedStateFromError() { return { tombe: true } }
  override componentDidCatch() { this.props.onErreur() }
  override render() { return this.state.tombe ? null : this.props.children }
}

/** Un personnage dans son décor. Son portrait est là tout de suite ; la 3D prend sa place une fois prête, ou jamais si elle ne s'ouvre pas. */
export function Scene({ qui, nom, className = '', marge = 'inset-0', children, ...p }: Omit<ComponentProps<typeof Vue3D>, 'onEchec' | 'onPret'> & { qui: string; nom: string; className?: string; children?: ReactNode; marge?: string }) {
  const [echec, setEchec] = useState(false), [pret, setPret] = useState(false)
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Fond id={p.look.fond} className="decor-3d absolute inset-0 size-full" />
      <div role="img" aria-label={`${nom} en trois dimensions`} className={`absolute ${marge}`}>
        <span className={`absolute inset-0 grid place-items-center transition-opacity delay-100 duration-200 ${pret ? 'opacity-0' : ''}`}><Portrait type={qui} taille={190} /></span>
        {!echec && <div className="absolute inset-0"><Filet onErreur={() => setEchec(true)}><Suspense fallback={null}><Vue3D {...p} onPret={() => setPret(true)} onEchec={() => { setEchec(true); setPret(false) }} /></Suspense></Filet></div>}
      </div>
      {children}
    </div>
  )
}
