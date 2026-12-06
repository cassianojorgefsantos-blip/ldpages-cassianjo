# Landing de vendas: Cassiano Jorge

Página que apresenta meus serviços de sites para negócios locais de Recife e leva o dono do negócio ao WhatsApp para pedir orçamento.

- No ar: https://ldpages.cassianjo.com.br
- Stack: Vite + TypeScript (sem framework), GSAP (ScrollTrigger, SplitText), Lenis
- Rodar: `npm install && npm run dev`
- Build: `npm run build`
- Capturas de tela: `npm run preview` e, depois, `npm run shots`

## Simulador de orçamento
- Preços: `src/precos.ts` (fonte: `freelancer-precos.md` no cofre, valores de lançamento). Lógica: `src/orcamento.ts`.
- Endereços (modelos, Instagram) em `vite.config.ts`: `BARBEARIA_URL`, `DEMO_BURGER_URL`, `CLINICA_URL`, `IG_URL`.
- Prints dos modelos: `node scripts/prints.mjs` (gera `public/img/burger-home.webp` e `clinica-home.webp`; sem o arquivo da clínica, a página mostra um placeholder).

### Deep link (atendente de IA, anúncios)
Na query (`/?plano=...`) ou no hash (`/#orcamento?plano=...`); a página rola até o simulador.
- `plano`: `landing`, `institucional`, `catalogo`, `agendamento`, `reforma`
- `extras`: ids separados por vírgula: `pagina, secao, form-email, galeria, cardapio-editavel, blog, agendamento-extra, area-cliente, pagamento, painel-edicao, seo, metricas, dominio-email, textos, ingles`
- `urgente`: `1` ou `sim` (+30%)
- `manut`: `nenhuma`, `basica`, `padrao`, `completa`, `completa-hosp` (sem ele vale a sugerida do pacote)

Exemplo: `/?plano=agendamento&extras=seo&manut=completa`
