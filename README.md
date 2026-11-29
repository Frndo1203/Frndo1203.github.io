# Portfolio — Fernando Oliveira

Site estático pessoal (Senior Data & AI Engineer), no ar em [https://frndo1203.github.io/](https://frndo1203.github.io/). O GitHub Pages serve a branch `main` pela raiz do repositório `Frndo1203/Frndo1203.github.io`.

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

## Publicar

O site público é o repositório `Frndo1203/Frndo1203.github.io`, Pages na branch `main`, pasta `/`. Caminhos de CSS, JS e imagens são relativos. Não há domínio customizado.

Este diretório (`portfolio-fernando`) é a cópia de trabalho local, sem remoto. Para atualizar o site no ar, copie os arquivos para aquele repositório, faça um commit por cima do `main` e um push normal (sem force-push).

## Placeholders ainda abertos

Estes textos ficam visivelmente marcados até o Fernando escrever o valor final. Não inventar:

- About: `[A short paragraph in Fernando's voice about how he works. To be written with him.]`
- Contact: `[One sentence invitation]`
- `[email]`, `[site]`, `[time zones]`, `[year]`
- Full CV: `[cv-link]`
- Forge: o link do projeto (`[link]`)
