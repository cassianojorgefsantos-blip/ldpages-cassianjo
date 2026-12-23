# Landing de vendas: Cassiano Jorge

Página que apresenta meus serviços de sites para negócios locais de Recife e leva o dono do negócio ao WhatsApp para pedir orçamento.

- No ar: https://ldpages.cassianjo.com.br
- Stack: Vite + TypeScript (sem framework), GSAP (ScrollTrigger, SplitText), Lenis
- Rodar: `npm install && npm run dev`
- Build: `npm run build`
- Capturas de tela: `npm run preview` e, depois, `npm run shots`

## Simulador de orçamento
- Preços: `src/precos.ts` (fonte: `freelancer-precos.md` no cofre, valores de lançamento). Contas, mensagem e links: `src/calculo.ts` (sem DOM). Tela: `src/orcamento.ts`.
- Envio: a seção `#enviar` mostra a mensagem pronta; o que a pessoa digita não é salvo, só vai para o WhatsApp.
- Conferir as contas e os links: `node scripts/testar-calculo.mjs`.
- Endereços (modelos, Instagram) em `vite.config.ts`: `BARBEARIA_URL`, `DEMO_BURGER_URL`, `CLINICA_URL`, `IG_URL`.
- Prints dos modelos: `node scripts/prints.mjs` (gera `public/img/burger-home.webp` e `clinica-home.webp`; sem o arquivo da clínica, a página mostra um placeholder).

### Deep link (atendente de IA, anúncios)
Na query (`/?plano=...`) ou no hash (`/#orcamento?plano=...`); a página rola até o simulador.
- `plano`: `landing`, `institucional`, `catalogo`, `agendamento`, `reforma`, `nenhum` (só planilha ou dashboard)
- `extras`: ids separados por vírgula: `pagina, secao, form-email, galeria, cardapio-editavel, blog, agendamento-extra, area-cliente, pagamento, painel-edicao, seo, metricas, dominio-email, textos, ingles`
- `dados`: ids separados por vírgula: `planilha-simples, planilha-completa, dashboard-planilha, automacao, dashboard-web, treinamento, manut-planilha`
- `urgente`: `1` ou `sim` (+30%)
- `manut`: `nenhuma`, `basica`, `padrao`, `completa`, `completa-hosp` (sem ele vale a sugerida do pacote)

Exemplo: `/?plano=agendamento&extras=seo&manut=completa`

## Páginas, segurança e métrica
- Quatro entradas na build (`vite.config.ts`): `/`, `/privacidade/`, `/termos/` e `404.html`. As três últimas usam `src/paginas.ts` e `src/paginas.css`.
- Cabeçalhos em `vercel.json`. A CSP não tem `unsafe-inline`: nada de `style=""`, `<style>` ou script inline (JSON-LD pode).
- Para testar a build com os cabeçalhos reais e o 404: `npm run build && node scripts/servir.mjs dist 5310`.
- Métrica: Vercel Web Analytics, sem cookies, com o endereço sem query nem hash (`src/metrica.ts`). Só roda na build publicada.
- Falhas de segurança: `public/.well-known/security.txt` (renovar `Expires` antes de 2027-12-01).
