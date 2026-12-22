---
name: product-demo-video
description: >-
  Produz vídeos profissionais de demonstração, apresentação e lançamento de produtos de software a partir da aplicação real. Use quando o usuário solicitar vídeos de produto, walkthroughs, tutoriais narrados ou materiais audiovisuais que combinem gravação de tela, narração e motion design.
license: MIT
compatibility: >-
  Requer Node.js, Python 3, FFmpeg/FFprobe, acesso ao código-fonte e execução local da aplicação, Agent Screenplay ou Playwright para captura de tela, ElevenLabs para narração e Remotion para composição e renderização.
metadata:
  author: aflume-labs
  version: "1.1.0"
  pattern: pipeline
  category: automation
---
# Product Demo Video

## Steps

### Step 1: Prepare

- Identifique o produto, o público-alvo, o roteiro e a duração desejada.
- Analise o código-fonte e execute a aplicação localmente.
- Valide a disponibilidade das ferramentas e credenciais necessárias.
- Prepare dados fictícios e representativos para a demonstração.
- Verifique se as funcionalidades descritas no roteiro existem na aplicação.
- Identifique a identidade visual do produto.
- Elabore um storyboard com cenas, duração, narração, ações e efeitos visuais.

### Step 2: Gate Check

Apresente o storyboard e o plano de produção ao usuário.

**Não prossiga até que o usuário confirme.**

### Step 3: Execute

Execute as seguintes etapas, validando cada resultado antes de prosseguir:

1. **Capture:** utilize Agent Screenplay ou Playwright para gravar os fluxos reais da aplicação. Ao usar Playwright, utilize `scripts/playwright-cursor.mjs` para cursor suave com clique discreto e transcodificação `WebM → MP4` intra-friendly para o Remotion.
2. **Voice-over:** utilize ElevenLabs para gerar a narração individual de cada cena, no idioma e tom definidos.
   - Prefira `eleven_multilingual_v2` com `use_speaker_boost: true` ao usar vozes da Voice Library — ou valide piso de ruído < `-55 dBFS` (clones comunitários no `eleven_v4` podem carregar ruído de sala da gravação original).
   - Antes de gerar todas as cenas, faça uma audição curta de 1 frase contendo siglas e termos críticos do domínio (expandindo siglas faladas quando soarem mais naturais por extenso) com `scripts/elevenlabs-voice.mjs audition`, e gere os áudios finais com `scripts/elevenlabs-voice.mjs generate` (com *request stitching*).
3. **Composition:** utilize Remotion para compor as cenas, criar motion design, transições, zooms, destaques e sincronizar áudio e vídeo. Para zooms e pans suaves com *clamp* automático de bordas, pode copiar o utilitário neutro `assets/remotion/camera.ts` para o projeto Remotion.
4. **Preview:** gere uma prévia e apresente ao usuário para aprovação.
5. **Render:** após aprovação, renderize o vídeo final em MP4, utilizando a resolução definida pelo usuário ou 1920×1080 por padrão.

Preserve a identidade visual do produto. Não invente telas, dados
apresentados como reais ou funcionalidades inexistentes.

Entregue o código-fonte da composição, os arquivos de captura,
os áudios individuais e o vídeo final.

### Step 4: Quality Check

Revise os resultados conforme `references/quality-checklist.md` e execute `scripts/probe-media.py` nos áudios individuais e no MP4 final (`--count-frames`) para validar metadados, decodificação integral, consistência de volume e piso de ruído, verificando:

- Fidelidade à aplicação real.
- Aderência ao roteiro aprovado.
- Consistência da identidade visual.
- Qualidade e pronúncia da narração.
- Sincronização audiovisual.
- Fluidez das animações e transições.
- Legibilidade dos elementos.
- Duração, resolução e formato.
- Integridade dos artefatos entregues.

Reporte o status de aprovação ou reprovação de cada critério.
Corrija os problemas identificados antes da entrega final.

## Resources

- `scripts/playwright-cursor.mjs`: cursor SVG suave com clique discreto e transcodificação `WebM → MP4` para gravações Playwright.
- `scripts/elevenlabs-voice.mjs`: audição comparativa de vozes (`audition`) e geração por cena com *request stitching* (`generate`).
- `scripts/probe-media.py`: validação programática via FFprobe/FFmpeg (metadados, `--count-frames`, RMS ativo, pico e piso de ruído).
- `assets/remotion/camera.ts`: utilitário neutro de câmera Remotion (zoom/pan com *clamp* automático de bordas).
- `references/quality-checklist.md`: critérios obrigatórios e formato do relatório final de validação.
