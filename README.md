# Portfolio — Fernando Oliveira

Site estático pessoal (Senior Data & AI Engineer), no ar em [https://frndo1203.github.io/](https://frndo1203.github.io/). O GitHub Pages serve a branch `main` pela raiz do repositório `Frndo1203/Frndo1203.github.io`.

O texto vive em `js/content.js`; a marcação segue a spec congelada da página (direção C). Os diagramas (hero e projetos) e o sprite de ícones são fragmentos da spec em `scripts/hero-funnel.html` e `scripts/page/`. A página funciona sem JavaScript: tudo já está no `index.html`. Com JavaScript, entram as animações do hero e dos diagramas, respeitando `?static=1`, `prefers-reduced-motion` e `@media print`.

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

Fontes Familjen Grotesk, Hanken Grotesk e Azeret Mono (OFL, licenças junto) estão em `fonts/`.

## Publicar

O site público é o repositório `Frndo1203/Frndo1203.github.io`, Pages na branch `main`, pasta `/`. Caminhos de CSS, JS e imagens são relativos. Não há domínio customizado.

Este diretório (`portfolio-fernando`) é a cópia de trabalho local, sem remoto. Para atualizar o site no ar, copie os arquivos para aquele repositório, faça um commit por cima do `main` e um push normal (sem force-push).

## CV

O PDF do currículo fica em `cv/Fernando_Oliveira_CV.pdf` (sem telefone). O link "Full CV" aponta para esse arquivo.
