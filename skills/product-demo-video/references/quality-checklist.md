# Product Demo Video — Quality Checklist

## 1. Product Accuracy

- [ ] Todas as funcionalidades apresentadas existem na aplicação.
- [ ] As gravações correspondem à interface real.
- [ ] Os fluxos demonstrados foram executados com sucesso.
- [ ] Nenhuma funcionalidade ou tela inexistente foi apresentada.
- [ ] Nenhum dado pessoal, credencial ou informação sensível está exposto.

## 2. Script & Storyboard

- [ ] O vídeo respeita o roteiro e o storyboard aprovados.
- [ ] Todas as cenas previstas estão presentes.
- [ ] A sequência narrativa é coerente.
- [ ] A duração respeita o limite acordado com o usuário.
- [ ] A narração corresponde ao conteúdo exibido em cada cena.

## 3. Visual Identity

- [ ] Cores, tipografia e logotipo respeitam a identidade do produto.
- [ ] A composição visual é consistente entre as cenas.
- [ ] Textos e elementos da interface são legíveis.
- [ ] Não existem sobreposições, cortes ou distorções involuntárias.

## 4. Screen Recording

- [ ] As gravações possuem resolução adequada.
- [ ] Os movimentos do cursor são naturais e intencionais.
- [ ] As interações são facilmente compreendidas.
- [ ] Não existem notificações, erros ou elementos de depuração indesejados.
- [ ] Tempos de espera desnecessários foram removidos ou acelerados.

## 5. Voice-over

- [ ] A narração utiliza o idioma e a voz definidos.
- [ ] A pronúncia de nomes, siglas e termos técnicos está correta (siglas expandidas quando soarem mais naturais na fala).
- [ ] O tom e o ritmo são consistentes, claros e adequados ao público-alvo entre todas as cenas.
- [ ] Todos os áudios individuais foram ouvidos/conferidos antes do render final.
- [ ] O áudio está livre de cortes, distorções e ruídos indesejados (piso de ruído `p05_floor <= -55 dBFS` e pico `< -0,5 dBFS`).
- [ ] O volume permanece consistente durante todo o vídeo (variação de RMS ativo entre cenas `<= 3 dB`).

## 6. Motion Design & Composition

- [ ] As animações e transições são fluidas e intencionais.
- [ ] Zooms e destaques direcionam a atenção para elementos relevantes.
- [ ] Os efeitos visuais não prejudicam a compreensão da interface.
- [ ] A narração está sincronizada com as ações demonstradas.
- [ ] Não existem frames vazios, congelamentos ou artefatos visuais involuntários.

## 7. Technical Validation

- [ ] O vídeo foi exportado em MP4.
- [ ] A resolução corresponde à especificação aprovada.
- [ ] A taxa de frames é consistente.
- [ ] O arquivo contém as faixas de áudio e vídeo esperadas.
- [ ] O arquivo é reproduzível integralmente e sem erros.
- [ ] A duração final foi validada.

Utilize `scripts/probe-media.py <video.mp4> --count-frames` e
`scripts/probe-media.py <pasta-de-audios>` (ou FFprobe equivalente) para
validar programaticamente metadados, decodificação integral de frames,
consistência de volume e piso de ruído.

## 8. Deliverables

- [ ] Código-fonte da composição Remotion.
- [ ] Arquivos originais de captura.
- [ ] Áudios individuais de cada cena.
- [ ] Storyboard e roteiro aprovados.
- [ ] Vídeo final renderizado.
- [ ] Instruções para reprodução e nova renderização.

## 9. Approval

- [ ] O storyboard foi aprovado pelo usuário.
- [ ] O preview foi aprovado antes da renderização final.

## Validation Report

Classifique cada critério como:

- PASS: verificado e aprovado.
- FAIL: verificado e reprovado.
- N/A: não aplicável, mediante justificativa.
- NOT VERIFIED: não foi possível verificar.

Não marque um critério como PASS sem evidência de verificação.
Não considere o vídeo concluído enquanto existirem critérios
obrigatórios classificados como FAIL ou NOT VERIFIED.

Corrija os problemas identificados, execute novamente as
verificações afetadas e apresente o relatório final ao usuário.

