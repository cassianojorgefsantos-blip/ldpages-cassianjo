/** Seção #enviar: campos opcionais, prévia da mensagem, abrir o WhatsApp e copiar. Nada é salvo. */
import { calcular, LIMITES, linhasMensagem, linkWhatsApp, textoWhatsApp, type Contato, type Estado, type Linha } from './calculo.ts'
import { aoMudar } from './orcamento'

export function iniciarEnvio(eventos: { abrir: () => void; copiar: () => void }) {
  const form = document.getElementById('env-form') as HTMLFormElement | null
  if (!form) return
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const msg = $('env-msg')
  const wa = $<HTMLAnchorElement>('env-wa')
  const copiar = $<HTMLButtonElement>('env-copy')
  const rotulo = $('env-copy-t')
  const status = $('env-status')
  const cont = $('env-cont')
  const campos = Object.keys(LIMITES) as (keyof Contato)[]
  const campo = (c: keyof Contato) => form.elements.namedItem(c) as HTMLInputElement | HTMLTextAreaElement
  campos.forEach((c) => (campo(c).maxLength = LIMITES[c]))

  let estado: Estado
  let linhas: Linha[] = []
  let vazio = false

  const render = () => {
    if (!estado) return
    const contato = Object.fromEntries(campos.map((c) => [c, campo(c).value])) as unknown as Contato
    vazio = calcular(estado).vazio
    linhas = linhasMensagem(estado, contato)

    if (vazio) msg.textContent = 'Sua mensagem aparece aqui quando você escolher um item.'
    else {
      /* só nós de texto: o que a pessoa digita nunca vira HTML */
      msg.replaceChildren(
        ...linhas.flatMap((l, i) => {
          const nos: (Node | string)[] = i ? ['\n'] : []
          if (l.rotulo) {
            const b = document.createElement('b')
            b.textContent = `${l.rotulo}:`
            nos.push(b)
            if (l.texto) nos.push(' ')
          }
          nos.push(l.texto)
          return nos
        }),
      )
    }

    if (vazio) {
      wa.removeAttribute('href')
      wa.setAttribute('role', 'link')
      wa.tabIndex = 0
    } else {
      wa.href = linkWhatsApp(linhas)
      wa.removeAttribute('role')
      wa.removeAttribute('tabindex')
    }
    for (const b of [wa, copiar]) {
      if (vazio) {
        b.setAttribute('aria-disabled', 'true')
        b.setAttribute('aria-describedby', 'env-vazio')
      } else {
        b.removeAttribute('aria-disabled')
        b.removeAttribute('aria-describedby')
      }
    }
    $('env-vazio').hidden = !vazio

    const n = campo('obs').value.length
    cont.hidden = n <= 400
    cont.textContent = `${n} de ${LIMITES.obs} caracteres`
  }

  form.addEventListener('input', render)
  form.addEventListener('submit', (e) => e.preventDefault())
  aoMudar((e) => {
    estado = e
    render()
  })

  /* aba aberta de um dia para o outro: refaz a conta antes de enviar, para o preço valer na data certa */
  wa.addEventListener('click', () => {
    render()
    if (!vazio) eventos.abrir()
  })

  /** Reserva para navegador sem clipboard (ex.: navegador de dentro de outro app). */
  const copiarAntigo = (texto: string) => {
    const t = document.createElement('textarea')
    t.value = texto
    t.readOnly = true
    t.className = 'sr'
    document.body.append(t)
    t.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {}
    t.remove()
    copiar.focus({ preventScroll: true })
    return ok
  }

  let volta = 0
  copiar.addEventListener('click', async () => {
    if (vazio) return
    render()
    const texto = textoWhatsApp(linhas)
    let ok = true
    try {
      await navigator.clipboard.writeText(texto)
    } catch {
      ok = copiarAntigo(texto)
    }
    clearTimeout(volta)
    status.classList.toggle('sr', ok)
    status.textContent = ok ? 'Mensagem copiada.' : 'Não consegui copiar. O texto da prévia ficou selecionado: copie por ali.'
    if (!ok) return void getSelection()?.selectAllChildren(msg)
    eventos.copiar()
    copiar.classList.add('is-ok')
    rotulo.textContent = 'Copiada'
    volta = window.setTimeout(() => {
      copiar.classList.remove('is-ok')
      rotulo.textContent = 'Copiar mensagem'
      status.textContent = ''
    }, 2000)
  })
}
