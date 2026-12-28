/**
 * Preços do simulador. Fonte única: ~/cofre-cassianjo/Cassianjo/carreira/freelancer/freelancer-precos.md
 * (versão 2026-12-04). `preco` é o de LANÇAMENTO (para os 3 primeiros clientes). Revisar junto com a nota.
 * `promo` é o da Promoção de Verão. Fonte: .../freelancer/resultados/precos-verao-2027.json (só o bloco público).
 * Nenhum número aqui é inventado: se mudar na nota, mude aqui.
 */

export type PacoteId = 'landing' | 'institucional' | 'agendamento' | 'catalogo' | 'reforma' | 'nenhum'
export type ManutId = 'nenhuma' | 'basica' | 'padrao' | 'completa' | 'completa-hosp'

export interface Pacote {
  id: PacoteId
  nome: string
  resumo: string
  preco: number
  /** preço na Promoção de Verão */
  promo?: number
  /** "Reforma" é "a partir de" na tabela */
  aPartirDe?: boolean
  /** prazo em dias, da tabela "Sites (venda)" */
  dias: [number, number]
  /** plano de manutenção sugerido (tabela "Manutenção de sites") */
  manutSugerida: ManutId
}

export interface Adicional {
  id: string
  nome: string
  resumo: string
  preco: number
  /** pacotes em que o item já vem incluso (não aparece) */
  jaInclui?: PacoteId[]
  /** só aparece nestes pacotes */
  soEm?: PacoteId[]
}

export interface Manut {
  id: ManutId
  nome: string
  resumo: string
  preco: number
}

export const PACOTES: Pacote[] = [
  { id: 'landing', nome: 'Landing page', resumo: '1 página, até 6 seções, WhatsApp, mapa, formulário e SEO básico', preco: 900, promo: 590, dias: [7, 7], manutSugerida: 'basica' },
  { id: 'institucional', nome: 'Site institucional', resumo: 'Até 5 páginas, galeria, serviços/preços e Google Meu Negócio', preco: 1800, promo: 1190, dias: [15, 15], manutSugerida: 'padrao' },
  { id: 'catalogo', nome: 'Cardápio / catálogo online', resumo: 'Fotos, categorias, filtro e pedido pelo WhatsApp', preco: 1800, promo: 1190, dias: [15, 15], manutSugerida: 'padrao' },
  { id: 'agendamento', nome: 'Site com agendamento', resumo: 'Agendamento online, área do cliente e painel do dono (como a Maré Alta)', preco: 2500, promo: 1590, dias: [20, 30], manutSugerida: 'completa' },
  { id: 'reforma', nome: 'Reforma de site existente', resumo: 'Visual novo e versão para celular, mantendo o conteúdo', preco: 800, promo: 490, aPartirDe: true, dias: [10, 10], manutSugerida: 'nenhuma' },
  { id: 'nenhum', nome: 'Não preciso de site', resumo: 'Quero só planilha ou dashboard', preco: 0, dias: [0, 0], manutSugerida: 'nenhuma' },
]

/** Catálogo de adicionais (mesmo preço no lançamento e no cheio). "Mini-jogo" fica de fora: é sob orçamento. */
export const ADICIONAIS: Adicional[] = [
  { id: 'pagina', nome: 'Página extra', resumo: 'Mais uma página no site', preco: 200, jaInclui: ['landing'] },
  { id: 'secao', nome: 'Seção extra', resumo: 'Ex.: perguntas frequentes, equipe', preco: 100, soEm: ['landing'] },
  { id: 'form-email', nome: 'Formulário com aviso por e-mail', resumo: 'A mensagem chega no seu e-mail', preco: 150 },
  { id: 'galeria', nome: 'Galeria de fotos', resumo: 'Grade ou carrossel com ampliar', preco: 150, jaInclui: ['institucional', 'agendamento'] },
  { id: 'cardapio-editavel', nome: 'Cardápio / preços editáveis', resumo: 'Você muda o preço sem me chamar', preco: 400 },
  { id: 'blog', nome: 'Blog ou notícias', resumo: 'Você publica textos pelo painel', preco: 700 },
  { id: 'agendamento-extra', nome: 'Agendamento online + painel', resumo: 'Como na barbearia', preco: 1500, jaInclui: ['agendamento'] },
  { id: 'area-cliente', nome: 'Área do cliente', resumo: 'Consultar e cancelar com código', preco: 400, jaInclui: ['agendamento'] },
  { id: 'pagamento', nome: 'Pagamento online', resumo: 'Pix e cartão pelo Mercado Pago ou Stripe', preco: 800 },
  { id: 'painel-edicao', nome: 'Painel para editar textos e fotos', resumo: 'Você atualiza o site sozinho', preco: 1000 },
  { id: 'seo', nome: 'SEO local', resumo: 'Google Meu Negócio, títulos, mapa do site, Search Console', preco: 300 },
  { id: 'metricas', nome: 'Métricas de visitas', resumo: 'Analytics, com explicação', preco: 100 },
  { id: 'dominio-email', nome: 'Domínio e e-mail profissional', resumo: 'Ex.: contato@negocio.com.br', preco: 150 },
  { id: 'textos', nome: 'Textos do site', resumo: 'Eu escrevo os textos de venda', preco: 300 },
  { id: 'ingles', nome: 'Versão em inglês', resumo: 'Site em 2 idiomas', preco: 500 },
]

export interface Dado {
  id: string
  nome: string
  resumo: string
  preco: number
  /** preço na Promoção de Verão */
  promo?: number
  /** cobrado por mês, fora do total do projeto */
  mensal?: boolean
  dias: [number, number]
}

/** Planilhas e dashboards (tabela "Dashboards e planilhas", lançamento). Looker Studio fica fora: ainda é "em breve". */
export const DADOS: Dado[] = [
  { id: 'planilha-simples', nome: 'Planilha simples', resumo: '1 controle: caixa, estoque, agenda ou clientes', preco: 200, promo: 120, dias: [3, 3] },
  { id: 'planilha-completa', nome: 'Planilha completa', resumo: 'Vendas, estoque e financeiro ligados, com resumo do mês', preco: 500, promo: 350, dias: [7, 7] },
  { id: 'dashboard-planilha', nome: 'Dashboard na planilha', resumo: 'Gráficos e filtros sobre a sua planilha', preco: 500, promo: 350, dias: [5, 5] },
  { id: 'automacao', nome: 'Automação da planilha', resumo: 'Gera relatório, envia e-mail, importa dados', preco: 300, promo: 200, dias: [3, 7] },
  { id: 'dashboard-web', nome: 'Dashboard web sob medida', resumo: 'Sistema com login e os números do negócio', preco: 2500, promo: 1590, dias: [20, 20] },
  { id: 'treinamento', nome: 'Treinamento de 1 hora', resumo: 'Por chamada de vídeo, gravada', preco: 80, promo: 50, dias: [0, 0] },
  { id: 'manut-planilha', nome: 'Manutenção da planilha', resumo: 'Até 1 h de ajustes por mês, suporte no WhatsApp', preco: 80, mensal: true, dias: [0, 0] },
]

/** Manutenção mensal (tabela "Manutenção de sites"). Contrato mínimo de 6 meses. */
export const MANUTENCAO: Manut[] = [
  { id: 'nenhuma', nome: 'Sem manutenção', resumo: 'Correção avulsa a R$ 70/hora, sem prazo garantido', preco: 0 },
  { id: 'basica', nome: 'Básica', resumo: 'Hospedagem, domínio e site monitorado. 1 h de ajustes/mês', preco: 100 },
  { id: 'padrao', nome: 'Padrão', resumo: 'Básica + relatório de visitas e segurança. 2 h/mês', preco: 180 },
  { id: 'completa', nome: 'Completa', resumo: 'Padrão + hospedagem Pro, backup do banco, correção em até 24 h úteis. 2 h/mês', preco: 300 },
  { id: 'completa-hosp', nome: 'Completa (hospedagem por sua conta)', resumo: 'Igual à Completa, com a hospedagem Pro paga por você', preco: 190 },
]

export const REGRAS = {
  urgencia: 0.3, // +30% sobre o projeto (prazo pela metade)
  entrada: 0.5, // 50% na entrada, 50% na entrega
  mesesAno: 12,
  mesesMinimoManut: 6,
  horaExtra: 70,
}

export const SITE_URL = 'https://ldpages.cassianjo.com.br'
export const WA_NUMERO = '5581995017137'

/** Janela da promoção, no fuso de Recife (UTC-3). Depois de `fim`, tudo volta ao lançamento sozinho. */
export const PROMO = {
  nome: 'Promoção de Verão',
  ate: '31/01/2027',
  inicio: Date.parse('2026-12-28T00:00:00-03:00'),
  fim: Date.parse('2027-01-31T23:59:59.999-03:00'),
  /** último dia para fechar e entrar no ar antes do Carnaval */
  carnaval: Date.parse('2027-01-20T23:59:59.999-03:00'),
}

export const promoAtiva = (agora = new Date()) => agora.getTime() >= PROMO.inicio && agora.getTime() <= PROMO.fim
export const carnavalAtivo = (agora = new Date()) => promoAtiva(agora) && agora.getTime() <= PROMO.carnaval
export const precoDe = (item: { preco: number; promo?: number }, agora = new Date()) => (promoAtiva(agora) ? item.promo ?? item.preco : item.preco)
