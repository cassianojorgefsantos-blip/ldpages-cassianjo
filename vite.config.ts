import { defineConfig } from 'vite'

// Constantes do site (trocar aqui quando o endereço definitivo existir)
const SITE_URL = 'https://ldpages.cassianjo.com.br'
const PORTFOLIO_URL = 'https://projetos.cassianjo.com.br'
const DEMO_BURGER_URL = 'https://burger.cassianjo.com.br'
const BARBEARIA_URL = 'https://barbearia.cassianjo.com.br'
const CLINICA_URL = 'https://clinica.cassianjo.com.br'
const PET_URL = 'https://pet.cassianjo.com.br'
const ACADEMIA_URL = 'https://academia.cassianjo.com.br'
const IG_URL = 'https://www.instagram.com/cassianjo.dev/'
const WA_MESSAGE = 'Oi, Cassiano! Vi sua página e quero um orçamento de site para o meu negócio.'
const WA_URL = 'https://wa.me/5581995017137?text=' + encodeURIComponent(WA_MESSAGE)

const map: Record<string, string> = { SITE_URL, PORTFOLIO_URL, DEMO_BURGER_URL, BARBEARIA_URL, CLINICA_URL, PET_URL, ACADEMIA_URL, IG_URL, WA_URL }

export default defineConfig({
  build: {
    target: 'es2022',
    cssMinify: true,
    rolldownOptions: { input: ['index.html', 'privacidade/index.html', 'termos/index.html', '404.html'] },
  },
  plugins: [
    {
      name: 'site-constants',
      transformIndexHtml: (html) => html.replace(/%([A-Z_]+)%/g, (m, k) => map[k] ?? m),
    },
  ],
})
