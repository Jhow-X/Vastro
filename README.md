# Vastro

Canvas infinito para caneta/mesa digitalizadora no Windows, no estilo do Samsung Notes / GoodNotes / Notability.
Roda offline, usando APIs nativas do Windows para reconhecer escrita e ler PDF.

## Recursos

- **Canetas**: tinteiro, esferográfica, lápis, pincel e caligrafia, com pressão, curva de pressão ajustável,
  estabilizador e suavização; marca-texto; borracha (traço inteiro ou parcial); laser; barra de canetas favoritas.
- **Reconhecimento**: formas (círculo, elipse, retângulo, triângulo, polígono, linha), setas retas/curvas em um ou
  dois traços, escrita à mão → texto, setas → símbolos (→ ↔ …), contas à mão ("12 × 7 =" ganha o resultado).
- **Diagramas**: preenchimento de formas (barra de seleção ou balde), texto dentro de formas, conectores que seguem
  as formas, post-its, tabelas, molduras.
- **Texto**: títulos, listas, listas numeradas, checklists clicáveis, negrito e itálico.
- **Organização**: pastas, favoritos, tags, busca por título/tag/escrita à mão, quadros protegidos por senha
  (conteúdo criptografado com AES-GCM).
- **PDF**: importar para anotar (páginas travadas no fundo), exportar PDF (por moldura, por página do PDF ou o
  quadro inteiro) e SVG.
- **Áudio**: gravação sincronizada com a escrita; no replay, toque num traço para ouvir aquele momento.
- **Navegação**: zoom/pinça, mini-mapa, busca no quadro (Ctrl+F), modo apresentação com as molduras (F5).
- **Caneta**: menu radial no botão lateral, ponta borracha, rejeição da palma, gestos de 2/3 dedos.
- **Réguas**: régua e transferidor para traçar retas e arcos.

## Estrutura

```
src/
  app/                 o app: HTML + CSS + JavaScript puro, sem dependências nem build
    index.html
    css/vastro.css
    js/core.js         canvas, ferramentas, formas/setas, escrita → texto, seleção, interface, ganchos
    js/library.js      biblioteca: pastas, favoritos, tags, busca
    js/lock.js         quadros com senha (criptografia)
    js/search.js       índice da escrita à mão, busca no quadro, contas à mão
    js/pdf.js          importar PDF; exportar PDF e SVG
    js/shapes.js       preenchimento, balde, texto em formas, conectores
    js/items.js        post-its, tabelas, barra de formatação de texto
    js/guides.js       régua e transferidor
    js/audio.js        gravação de áudio sincronizada
    js/pen.js          estabilizador, curva de pressão, conta-gotas, canetas favoritas
    js/view.js         mini-mapa, molduras, apresentação
  server/
    vastro-server.ps1  servidor local (PowerShell): serve o app e expõe
                       /recognize, /recognize-batch (Windows.UI.Input.Inking) e
                       /pdf-open, /pdf-page (Windows.Data.Pdf)
  launcher/
    Launcher.cs        o Vastro.exe: extrai o app para %LOCALAPPDATA%\Vastro e liga o servidor
assets/
  Vastro.ico           gerado pelo build
scripts/
  build.ps1            gera assets\Vastro.ico e dist\Vastro.exe
  dev.ps1              roda direto do código-fonte, sem compilar
```

Os módulos se ligam ao núcleo por ganchos (`on('open'|'change'|'render'|'overlay'|…)`, `claim('pointerdown')`)
e registros (`itemRenderers`, `insertMenuItems`, `moreMenuItems`…), definidos no começo de `core.js`.

## Rodar e compilar

Requer só o Windows 10/11 (PowerShell 5.1, .NET Framework 4 e Microsoft Edge já vêm com ele).

```powershell
# desenvolvimento (porta 47700, quadros separados dos de verdade)
powershell -ExecutionPolicy Bypass -File scripts\dev.ps1

# gerar dist\Vastro.exe
powershell -ExecutionPolicy Bypass -File scripts\build.ps1
```

O reconhecimento de escrita usa o pacote de manuscrito do idioma instalado no Windows
(Configurações → Hora e idioma → Idioma → Português (Brasil) → Manuscrito).

## Dados

Os quadros ficam no armazenamento do Edge (IndexedDB `tinta-canvas`, nome de quando o app se chamava Tinta)
para a origem `http://localhost:47615`. A porta e o nome do banco não podem mudar, senão os quadros somem do app.
Use **⋯ → Backup do quadro (.json)** para exportar e **Importar** na biblioteca para restaurar.
