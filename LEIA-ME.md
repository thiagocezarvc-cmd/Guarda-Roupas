# Meu Guarda-Roupa (PWA)

App instalável (index.html + img/ + manifest + service worker). JavaScript puro, sem build.
Funciona offline e salva peças, fotos, favoritos e checklist no próprio aparelho (IndexedDB).

## Colocar na tela de início
1. Publique esta pasta em qualquer hospedagem estática HTTPS (GitHub Pages, Netlify, Cloudflare Pages).
2. iPhone: abra no Safari > Compartilhar > "Adicionar à Tela de Início".
   Android: abra no Chrome > menu ⋮ > "Instalar app".

Teste local: `python3 -m http.server` e abra http://localhost:8000

## Atenção
Os dados ficam só no aparelho (não sincronizam entre celulares). Os que estavam na conta do Claude não vieram no zip.
Ao mudar arquivos, aumente `V` em sw.js para o celular atualizar.
