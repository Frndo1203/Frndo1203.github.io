# Portfolio — Fernando Oliveira

Site estático pessoal (Senior Data & AI Engineer). Pronto para o GitHub Pages servir da raiz do repositório ou de `/docs`. **Ainda não está publicado.**

O texto vive em `js/content.js`. A página funciona sem JavaScript: o conteúdo (incluindo os diagramas estáticos) já está no `index.html`. Com JavaScript, entram as animações (hero, revelação ao rolar, linha do tempo e fluxo nos diagramas), respeitando `prefers-reduced-motion` e `@media print`.

## Rodar localmente

Não há passo de build obrigatório. Na raiz deste repositório:

```bash
python3 -m http.server 8080
```

Abra http://localhost:8080/.

Se você alterar `js/content.js` e quiser atualizar o HTML estático, rode (Node, sem dependências):

```bash
node scripts/build.mjs
```

Fontes IBM Plex (OFL) estão em `fonts/`.

## Publicar no GitHub Pages (quando houver ok explícito)

1. Crie o repositório no GitHub e faça o push da branch `main` (este clone local ainda não tem remoto).
2. Em Settings → Pages, escolha Deploy from a branch: `main`, pasta `/` (raiz).
3. Se preferir servir de `/docs`, mova `index.html`, `css/`, `js/`, `assets/`, `fonts/` e `.nojekyll` para `/docs` e aponte o Pages para `/docs`.
4. Não compre domínio nem ligue um endereço customizado até isso ser pedido. O endereço padrão fica `https://<usuario>.github.io/<repo>/`.

Caminhos de CSS, JS e imagens são relativos, então o site funciona tanto na raiz quanto em um subcaminho.

## Placeholders ainda abertos

Estes textos ficam visivelmente marcados até o Fernando escrever o valor final. Não inventar:

- About: `[A short paragraph in Fernando's voice about how he works. To be written with him.]`
- Contact: `[One sentence invitation]`
- `[email]`, `[site]`, `[time zones]`, `[year]`
- Full CV: `[cv-link]`
- Forge: o link do projeto (`[link]`)
