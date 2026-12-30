import { useEffect, useSyncExternalStore } from 'react'

const screens = {
  home: { hash: '', title: 'Nvendas' },
  sell: { hash: '#vender', title: 'Vender · Nvendas' },
  products: { hash: '#produtos', title: 'Produtos e preços · Nvendas' },
  settings: { hash: '#configuracoes', title: 'Configurações · Nvendas' },
}

export type ScreenName = keyof typeof screens

const screenNames = Object.keys(screens) as ScreenName[]

function subscribe(onChange: () => void): () => void {
  addEventListener('hashchange', onChange)
  return () => removeEventListener('hashchange', onChange)
}

function readScreen(): ScreenName {
  return screenNames.find((name) => screens[name].hash === location.hash) ?? 'home'
}

export function getScreenLink(screenName: ScreenName): string {
  return screens[screenName].hash || '#'
}

export function openScreen(screenName: ScreenName): void {
  location.hash = screens[screenName].hash
}

export function useScreen(): ScreenName {
  const screenName = useSyncExternalStore(subscribe, readScreen)

  useEffect(() => {
    document.title = screens[screenName].title
    scrollTo(0, 0)
  }, [screenName])

  return screenName
}
