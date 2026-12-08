# Asset de garras de lobisomem

- Criado em 8 de dezembro de 2026 com a ferramenta integrada `image_gen`, com fundo transparente; sem recurso à alternativa CLI/API própria.
- Ficheiro: [`public/assets/effects/werewolf-claw.png`](../../../public/assets/effects/werewolf-claw.png).
- PNG, 1254 × 1254, canal alpha preservado. Sem pós-processamento da imagem.
- Aplicado por `src/claw-renderer.js` em dois golpes cruzados. O renderer mantém a proporção quadrada da imagem.
- O sangue é desenhado pelo efeito; não está incorporado no PNG.
- A imagem foi inspecionada na geração e no componente local em Chrome. Ainda falta validação visual em telemóvel.

## Prompt final usado

Create one photorealistic VFX game sprite: a living werewolf's hand and short furry wrist, isolated on a genuinely transparent background. Dorsal three-quarter view, wrist at upper center and fingers pointing down, poised in a vicious raking attack. Four anatomically convincing thick canine-humanoid fingers spread enough to read separately, with long sharply curved natural dark keratin claws; a partially visible side thumb. Dense coarse charcoal-grey wolf fur, individually resolved hairs on the silhouette, tough leathery knuckle skin, credible tendons, tiny keratin growth ridges and worn ivory highlights on the claw edges. Cinematic practical-creature realism, realistic physical materials, neutral soft key light from upper left and restrained rim light so the dark fur stays readable on dark backgrounds. Entire hand, all claw tips and short wrist visible with generous transparent padding. No full creature, no face, no severed stump, no injuries, no background, no ground shadow, no typography, no borders, no logos, no metal blades, no armor, no magical spikes, no cartoon or illustration. The asset will be animated twice across a blood-red card in opposite diagonal directions; keep the silhouette clean and the pose forceful. High detail, crisp focus, square composition.

## Revisão frontal

Asset ativo: `public/assets/effects/werewolf-claw-frontal.png`, gerado por edição da imagem original com `image_gen`, com transparência preservada. Palma para a vítima, dedos fletidos e unhas projetadas para a frente. O original foi preservado.

Direção pedida na edição: frontal attack from the victim’s point of view; wrist below, palm facing camera, four flexed fingers with hooked nail tips projecting toward the lens and slightly downward; photorealistic grey fur and natural keratin; isolated transparent background.

Os quatro pontos de contacto foram medidos na imagem. A mão e os rasgões usam a mesma transformação, com dois golpes diagonais descendentes de 160 ms. Salpicos e gotas só começam depois de a unha passar pelo respetivo ponto.

## Primeira revisão dorsal (substituída)

Ficheiro: `public/assets/effects/werewolf-claw-dorsal.png`. Edição pela ferramenta integrada `image_gen`, transparência preservada e versões anteriores guardadas. Pontos das unhas recalibrados no renderer.

Prompt: Change ONLY which side of the hand faces the camera: show the DORSAL BACK of the hand, covered in grey wolf fur with visible knuckles and tendons, never the palm or palm pads/creases. Keep wrist entering from bottom center and four fingers at the top, curled forward over the knuckles with dark curved keratin nails pointing toward the victim/camera and slightly downward. Keep the same realistic creature, grey fur, lighting, square composition, hand scale, and transparent background. Preserve four distinct nail tip locations as closely as possible: normalized x,y approx (0.265,0.470), (0.426,0.415), (0.583,0.424), (0.742,0.454). Anatomically plausible dorsal view of a raised claw, foreshortened fingers curling away from the back into a raking attack. Thumb at side. No exposed palm surface. Whole hand visible. No text, no added blood, no background, no metal, no armor. This is a replacement sprite for two fast downward crossed attacks on a game card.

## Correção anatómica dorsal (ativa)

Asset: `public/assets/effects/werewolf-claw-dorsal-v2.png`. Editado com a ferramenta integrada `image_gen`, com fundo transparente. A versão anterior tinha unhas invertidas e foi substituída.

Prompt: Correct the ANATOMY of this werewolf game sprite, preserving its photorealistic grey fur, realistic keratin, lighting and transparent background. The reference is anatomically WRONG: nails fold backwards down across the back of the hand. Replace the finger and nail pose entirely. Show the BACK / DORSUM of a raised LEFT hand, wrist entering from bottom center. Four fingers extend UPWARD from knuckles, slightly spread, with correctly placed long nails emerging at the DISTAL END of each finger, extending further UPWARD beyond the fingertips. The nail tips occupy the TOP silhouette of the image, NOT the middle of the hand. Nails gently hook AWAY from the camera toward the hidden palm, with a slight three-quarter camera view to make this curvature clear. Do not bend fingers or nails backwards over the dorsal surface. Think anatomically correct dorsal view of an open clawed hand reaching upward against a vertical surface: wrist at bottom, furry back in center, fingers above, pointed nails at top. Thumb on left side pointing up/out. Entire hand and every nail visible with transparent margin. Four clearly separated finger chains wrist-knuckle-finger-nail. No nails growing from knuckles, no reversed claws, no palm creases, no text, no background. The creature will rake a card in two fast diagonal strokes; realistic anatomy has priority over matching the old nail positions.

## Decisão final

O utilizador aprovou retirar a mão/garra, mantendo os rasgões e sangue na carta. Nenhum destes PNG é usado pelo efeito atual. As indicações «ativa» acima referem-se à fase histórica de cada experiência, não ao estado final. Os ficheiros foram preservados neste checkpoint para referência.
