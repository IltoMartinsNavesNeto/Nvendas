import { useSyncExternalStore } from 'react'

const screens = {
  home: { hash: '', title: 'Nvendas' },
  sell: { hash: '#vender', title: 'Novo pedido · Nvendas' },
  cart: { hash: '#pedido', title: 'Seu pedido · Nvendas' },
  products: { hash: '#produtos', title: 'Produtos e preços · Nvendas' },
  orders: { hash: '#pedidos', title: 'Meus pedidos · Nvendas' },
  settings: { hash: '#ajustes', title: 'Ajustes · Nvendas' },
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

export function getScreenTitle(screenName: ScreenName): string {
  return screens[screenName].title
}

export function openScreen(screenName: ScreenName): void {
  location.hash = screens[screenName].hash
}

/** Troca a tela sem criar um passo a mais no botão Voltar. */
export function replaceScreen(screenName: ScreenName): void {
  location.replace(getScreenLink(screenName))
}

export function useScreen(): ScreenName {
  return useSyncExternalStore(subscribe, readScreen)
}
