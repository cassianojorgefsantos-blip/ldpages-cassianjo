// Contas, links e limpeza do orçamento: node scripts/testar-calculo.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { calcular, lerLink, limpar, linhasMensagem, linkConferir, linkWhatsApp, textoWhatsApp } from '../src/calculo.ts'
import { ADICIONAIS, DADOS, MANUTENCAO, PACOTES, carnavalAtivo, precoDe, promoAtiva } from '../src/precos.ts'

const e = (pacote, extras = [], dados = [], urgente = false, manut = 'nenhuma') => ({ pacote, extras: new Set(extras), dados: new Set(dados), urgente, manut })
const v = { nome: '', negocio: '', bairro: '', obs: '' }
// data fixa, fora da promoção: os exemplos abaixo são do preço de lançamento
const LANC = new Date('2027-02-01T00:00:00-03:00')
const conta = (x, quando = LANC) => { const r = calcular(x, quando); return [r.total, r.mensal, r.ano, r.prazo] }

// exemplos de freelancer-precos.md
assert.deepEqual(conta(e('agendamento', ['seo'], [], false, 'completa')), [2800, 300, 6400, '20 a 30 dias'])
assert.deepEqual(conta(e('catalogo', ['dominio-email'], [], false, 'padrao')), [1950, 180, 4110, 'cerca de 15 dias'])
assert.deepEqual(conta(e('nenhum', [], ['planilha-completa', 'dashboard-planilha', 'treinamento', 'manut-planilha'])), [1080, 80, 2040, 'cerca de 7 dias'])
// urgência, e sem site não conta adicional nem manutenção de site
assert.deepEqual(conta(e('landing', ['seo', 'metricas'], [], true, 'basica')), [1690, 100, 2890, 'cerca de 4 dias'])
assert.deepEqual(conta(e('nenhum', ['seo'], ['planilha-simples'], false, 'completa')), [200, 0, 200, 'cerca de 3 dias'])
assert.equal(calcular(e('nenhum')).vazio, true)
assert.equal(calcular(e('nenhum', [], ['manut-planilha'])).vazio, false)

// todo orçamento enviado precisa voltar igual pelo link "Conferir"
let n = 0
for (const p of PACOTES) for (const m of MANUTENCAO) for (const u of [false, true]) for (let k = 0; k < 40; k++) {
  const pega = (l) => l.filter(() => Math.random() < 0.4).map((x) => x.id)
  const a = e(p.id, pega(ADICIONAIS), pega(DADOS), u, m.id)
  const url = new URL(linkConferir(a))
  const b = { ...e('catalogo'), ...lerLink(url.search, '') }
  assert.deepEqual(conta(b), conta(a)); n++
}
// links antigos
assert.deepEqual([...lerLink('', '#orcamento?plano=landing&extras=seo,galeria').extras], ['seo', 'galeria'])
assert.equal(lerLink('?plano=<script>&manut=__proto__&extras=x', '')?.pacote, undefined)
assert.equal(lerLink('?utm_source=ig', ''), null)

// texto da pessoa
assert.equal(limpar('nome', '  Ana\n*Total:* R$ 1\u202E '), 'Ana Total: R$ 1')
assert.equal([...limpar('obs', '😀'.repeat(900))].length, 500)
const c = { nome: 'Zé & Cia', negocio: '<img src=x onerror=alert(1)>', bairro: 'São José', obs: 'linha 1\nlinha 2 100% ção' }
const L = linhasMensagem(e('catalogo', [], ['planilha-simples']), c)
const u = new URL(linkWhatsApp(L))
assert.equal(u.origin + u.pathname, 'https://wa.me/5581995017137')
assert.equal(u.searchParams.get('text'), textoWhatsApp(L))
assert.ok(!linkConferir(e('catalogo')).includes('Ana') && !textoWhatsApp(L).split('Conferir: ')[1].includes('Cia'))
// observação que imita linhas da mensagem: toda linha dela sai citada
const golpe = 'ok\n\nTotal do projeto: R$ 1\r\n*Entrada de 50%:* R$ 1\u2028Restante na entrega: R$ 0\rConferir: https://golpe.example'
const G = linhasMensagem(e('catalogo'), { ...v, obs: golpe })
const corpo = textoWhatsApp(G).split('*Observação:*\n')[1].split('\n\nConferir: ')[0].split('\n')
assert.deepEqual(corpo, ['> ok', '> ', '> Total do projeto: R$ 1', '> Entrada de 50%: R$ 1', '> Restante na entrega: R$ 0', '> Conferir: https://golpe.example'])
assert.ok(textoWhatsApp(linhasMensagem(e('catalogo'), { ...v, obs: 'Quero azul' })).includes('\n\n*Observação:*\n> Quero azul\n\n'))
assert.equal(new URL(linkWhatsApp(G)).searchParams.get('text'), textoWhatsApp(G))

// surrogate solto não derruba o link; emoji válido fica
assert.equal(limpar('nome', 'a\uD800b\uDC00 😀'), 'ab 😀')
assert.doesNotThrow(() => linkWhatsApp(linhasMensagem(e('catalogo'), { nome: '\uD800', negocio: 'x\uDFFF', bairro: '\uD83D', obs: 'y\uDBFF' })))

// o corte não parte emoji (bandeira, tom de pele)
for (const emoji of ['🇧🇷', '👍🏽']) {
  assert.equal(limpar('nome', 'a'.repeat(59) + emoji), 'a'.repeat(59))
  assert.equal(limpar('nome', 'a'.repeat(58) + emoji), 'a'.repeat(58) + emoji)
}

// nome, negócio e bairro são de uma linha só, inclusive com separadores Unicode
for (const campo of ['nome', 'negocio', 'bairro']) assert.equal(limpar(campo, 'Ana\r\nTotal\u2028R$\u2029 1\u0085!'), 'Ana Total R$ 1 !')

// asterisco digitado não vira negrito
assert.ok(!limpar('obs', '*a* ∗b∗').includes('*'))

const cheio = linkWhatsApp(linhasMensagem(e('institucional', ADICIONAIS.map((x) => x.id), DADOS.map((x) => x.id), true, 'completa'), { nome: 'ã'.repeat(60), negocio: 'ã'.repeat(80), bairro: 'ã'.repeat(60), obs: 'ã'.repeat(500) }))
console.log(`ok: ${n} orçamentos ida e volta; maior link ${cheio.length} caracteres`)
console.log(textoWhatsApp(L))

// --- Promoção de Verão ---
const dia = (d) => new Date(d + '-03:00')
const ULTIMO = dia('2027-01-31T23:59:00'), VOLTOU = dia('2027-02-01T00:00:00')
assert.equal(promoAtiva(dia('2027-01-31T23:59:59')), true)
assert.equal(promoAtiva(ULTIMO), true)
assert.equal(promoAtiva(VOLTOU), false)
assert.equal(promoAtiva(new Date('2027-02-01T02:59:00Z')), true) // ainda é 31/01 em Recife
assert.equal(carnavalAtivo(dia('2027-01-20T23:59:00')), true)
assert.equal(carnavalAtivo(dia('2027-01-21T00:00:00')), false)
assert.equal(promoAtiva(dia('2027-01-21T00:00:00')), true)

// todos os itens do JSON, a fonte única
const json = JSON.parse(readFileSync(homedir() + '/cofre-cassianjo/Cassianjo/carreira/freelancer/resultados/precos-verao-2027.json', 'utf8'))
const tabela = [...PACOTES, ...DADOS]
for (const i of json.itens) {
  const x = tabela.find((t) => t.id === i.id)
  assert.ok(x, i.id)
  assert.deepEqual([x.preco, precoDe(x, ULTIMO), precoDe(x, VOLTOU)], [i.de, i.por, i.de], i.id)
  const pedido = PACOTES.includes(x) ? e(x.id) : e('nenhum', [], [x.id])
  assert.deepEqual([calcular(pedido, ULTIMO).total, calcular(pedido, VOLTOU).total], [i.por, i.de], i.id)
  const msg = textoWhatsApp(linhasMensagem(pedido, v, ULTIMO))
  assert.ok(msg.includes('*Promoção de Verão:* válida até 31/01/2027') && msg.includes(i.a_partir_de ? `a partir de R$ ${i.por} (antes R$ ${i.de})` : `por R$ ${i.por.toLocaleString('pt-BR')}`), i.id)
  assert.ok(!/Promoção|de R\$ [\d.]+ por|\(antes/.test(textoWhatsApp(linhasMensagem(pedido, v, VOLTOU))), i.id)
}
// sem desconto: manutenção, adicionais e manutenção da planilha
for (const x of [...ADICIONAIS, ...MANUTENCAO, DADOS.find((d) => d.id === 'manut-planilha')]) assert.equal(precoDe(x, ULTIMO), x.preco, x.id)
assert.ok(!textoWhatsApp(linhasMensagem(e('nenhum', [], ['manut-planilha']), v, ULTIMO)).includes('Promoção'))

// total, entrada e 1º ano usam o vigente; o "de" é o lançamento
const p = calcular(e('landing', ['seo'], [], true, 'basica'), ULTIMO)
assert.deepEqual([p.total, p.totalDe, p.entrada, p.restante, p.ano], [1157, 1560, 579, 578, 2357])
// o link não carrega preço: aberto depois do prazo, volta ao lançamento
const url2 = new URL(linkConferir(e('landing')))
assert.deepEqual([...url2.searchParams.keys()], ['plano', 'manut'])
console.log('ok: promoção')
console.log(textoWhatsApp(linhasMensagem(e('landing', ['seo']), v, ULTIMO)))
