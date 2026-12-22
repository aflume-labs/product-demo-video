---
name: product-demo-video
description: >-
  Produz vídeos profissionais de demonstração, apresentação e lançamento de produtos de software a partir da aplicação real. Use quando o usuário solicitar vídeos de produto, walkthroughs, tutoriais narrados ou materiais audiovisuais que combinem gravação de tela, narração e motion design.
license: MIT
compatibility: >-
  Requer acesso ao código-fonte e execução local da aplicação, Agent Screenplay ou Playwright para captura de tela, ElevenLabs para narração, Remotion para composição e renderização, e FFprobe para validação técnica.
metadata:
  author: aflume-labs
  version: "1.0.0"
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

1. **Capture:** utilize Agent Screenplay ou Playwright para gravar os fluxos reais da aplicação.
2. **Voice-over:** utilize ElevenLabs para gerar a narração individual de cada cena, no idioma e tom definidos.
3. **Composition:** utilize Remotion para compor as cenas, criar motion design, transições, zooms, destaques e sincronizar áudio e vídeo.
4. **Preview:** gere uma prévia e apresente ao usuário para aprovação.
5. **Render:** após aprovação, renderize o vídeo final em MP4, utilizando a resolução definida pelo usuário ou 1920×1080 por padrão.

Preserve a identidade visual do produto. Não invente telas, dados
apresentados como reais ou funcionalidades inexistentes.

Entregue o código-fonte da composição, os arquivos de captura,
os áudios individuais e o vídeo final.

### Step 4: Quality Check

Revise os resultados conforme `references/quality-checklist.md`,
verificando:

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
