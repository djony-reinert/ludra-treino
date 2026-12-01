# Treino de Ludra

Treine as mecânicas do **Eternal Ludra (Normal e Hard)** de Aion 2 direto no navegador: Draupnir, Urugugu, tabuleiros, Zikel, cores e pizza, Ure's Area e mais. Escolha a sua classe (Ranged DPS, Healer, Melee DPS, Gladiador, Templar), escolha a mecânica e jogue. Tudo o que é aleatório muda a cada tentativa, e você pode voltar no tempo para repetir o trecho em que errou.

### ▶ Jogar agora: **https://ludra-treino.vercel.app**

Funciona no computador (teclado e mouse) e no celular (tela cheia, deitado, com joystick).

### Ludra Hard

No passo 1 da página escolha **Ludra: Normal** ou **Hard**. O Hard muda só o que as gravações do Hard mostram; o resto da luta fica igual ao Normal:

| Mecânica | No Hard |
|---|---|
| Urugugu | Seis bolas: duas vermelhas (a da frente é do Gladiador, a da cauda do Melee DPS) e quatro azuis |
| Zikel (todas as variantes) | Um círculo de raio em cada jogador a cada Zikel: segue você até o estouro, fica no chão e o raio cai logo depois (40% por círculo, somando). Shift vira esquiva |
| Tabuleiros | Um anel vermelho segue 5 jogadores no primeiro tabuleiro e todos no segundo: quem fica dentro do anel de alguém toma dano a cada 0,4 s; dentro do quadrado azul o anel some |

O link também guarda o modo: `?treino=zikel&modo=hard`.

## Vídeos

| No computador | No celular |
|---|---|
| [![Prévia no computador](docs/preview-desktop.gif)](docs/video-desktop.mp4) | [![Prévia no celular](docs/preview-celular.gif)](docs/video-celular.mp4) |

As prévias acima são trechos; clique numa delas para abrir o vídeo completo (para regravar os vídeos, veja `tools/video/README.md`).

## Controles

| Computador | Celular | O que faz |
|---|---|---|
| `W` `A` `S` `D` | arraste o dedo no lado esquerdo | andar |
| `Espaço` (de novo no ar: planar) | botão de pular | pular / planar |
| `Shift` | botão de esquiva | esquivar (no instante do golpe é a esquiva perfeita) |
| `Q` | botão de postura | postura (só melee e tank) |
| segurar `R` | botão de voltar | voltar no tempo |
| `N` | botão novo | começar de novo |
| `P` | botão de pausa | pausar |
| mouse (clique na arena) | arraste no lado direito, pinça para zoom | câmera |

A sensibilidade do mouse, o zoom e outros ajustes ficam no botão **Câmera** da página.

## Rodar no seu computador

Não precisa instalar nada: o jogo é só HTML, CSS e JavaScript, sem etapa de build.

1. Baixe o código: **Code → Download ZIP** aqui no GitHub (e descompacte), ou
   ```
   git clone https://github.com/djony-reinert/ludra-treino.git
   ```
2. Abra o arquivo `dist/index.html` no navegador (Chrome, Edge ou Firefox). Pronto.

Se o seu navegador bloquear algo ao abrir o arquivo direto, use um servidor local (precisa de Python):

```
cd dist
python -m http.server 8765
```

e acesse http://localhost:8765.

## Testes

Para conferir que nada quebrou, rode o teste de fumaça (precisa de Node 18 ou mais novo). Ele joga todos os treinos, com todas as classes, na vista 3D e na 2D, do começo ao fim, e volta no tempo. Falha se algum erro aparecer.

```
node tools/smoke.js                 # todos os treinos
node tools/smoke.js zikel2,board2   # só alguns
```

## Contribuir

Ideias, correções de tempo e novas mecânicas são bem-vindas: abra uma *issue* ou um *pull request*. Antes, leia as **Regras do projeto** lá embaixo: a principal é não inventar mecânica.

## Como o código está organizado

```
dist/
  index.html            página; a ordem dos <script> é a ordem de carga
  style.css             visual da página
  three.min.js          three.js r160 (não editar)
  src/
    core.js             utilidades, classes (roleKind, hasGuard...), say() e win()
    registry.js         defineStage / defineDrill: o contrato de cada fase da luta
    mechanics/          UMA implementação de cada mecânica compartilhada
      waves.js          patadas: pata levantando, aviso laranja na borda, onda Draupnir
      orbs.js           bolas caindo do céu (altura, alcance do pulo)
      tornados.js       tornados que perseguem, toque, dano por tick
      links.js          link entre azul e vermelho, dano por tick
    render/
      kit3d.js          peças 3D: aliado, tornado, bola, faixa de onda, textos
      kit2d.js          desenho da vista 2D (quando não há WebGL)
      hero.js           o personagem: corpo, asas do Ludra (planar) e animações
    stages/             uma fase da luta por arquivo
      draupnir.js  urugugu.js  retorno.js  board.js  zikel.js
      colors.js  circles.js  cuts.js
      tornado-drill.js  variante "com tornados" (Zikel, cores, cortes)
    scene.js            vista 3D: Ludra, o personagem, a câmera e o que todas as fases dividem
    thumbs.js           miniaturas das mecânicas no menu
    ui.js               menu: classe e mecânica
    game.js             motor: teclado, movimento, pulo, planar, esquiva, postura, relógio,
                        voltar no tempo (R), HUD, vista 2D, tela de derrota/vitória
tools/smoke.js          teste de fumaça
```

### Fase (stage) e treino (drill)

- **Fase** é um pedaço da luta, com linha do tempo, arena e regras próprias. Por exemplo, o Zikel.
- **Treino** é o que aparece no menu: uma fase mais opções. Por exemplo, Zikel com cores e tornados (`{colors:true, tornados:true}`).
- Treinos com o mesmo `card` viram um único cartão no menu, e as variantes aparecem como botões em cima da arena.

`src/registry.js` documenta tudo o que uma fase pode definir. Uma fase não desenha nem testa sozinha as mecânicas compartilhadas. Ela só devolve listas, e o motor faz o resto:

| A fase devolve | O motor faz |
|---|---|
| `slams()` patadas `{x, y, at, leg, wave, speed, warn}` | Levanta a pata antes, mostra o aviso laranja (quando o Ludra está na borda), desenha a onda e mata quem estiver no chão quando a onda passa |
| `orbs()` bolas caindo `{x, y, spawn, ground, radius, red}` | Desenha a bola e o anel de pouso; `touchingOrb(o)` diz se o jogador alcança |
| `people()` aliados `{x, y, team, dead, shell}` | Desenha os aliados nas vistas 3D e 2D |
| `links()` pares ligados | Desenha os raios do link (o dano vem de `linkDamage`) |
| `myColor()` | Anel e bolinha de cor no personagem |
| `arena: "edge"` | Plataforma quadrada com o Ludra na borda |

Quer **disparar uma onda Draupnir** em qualquer fase? Basta pôr um item em `slams()`. Não existe outra cópia da onda no código.

## Adicionar uma mecânica nova

1. Crie `dist/src/stages/minha-fase.js` com `defineStage({...})` e `defineDrill({...})`. Use `circles.js` ou `cuts.js` como modelo: são os arquivos mais curtos.
2. Inclua o arquivo em `index.html`, antes de `scene.js`.
3. Desenhe a miniatura em `src/thumbs.js`, com a chave igual ao `card` (ou ao `id`) do treino.
4. Se a mecânica já existe em outra fase (onda, bola, tornado, link), use a de `src/mechanics/`. Se ela é nova e vai aparecer em mais de uma fase, crie um arquivo em `src/mechanics/` e use em todas.
5. Rode `node tools/smoke.js`.

## Regras do projeto

- **Não invente mecânica.** Tempos, áreas e danos vêm de gravações da luta, lidas quadro a quadro, ou do que a raid informou. Anote a fonte no comentário (por exemplo, "tank recording 00-24-32"). O que for chute fica marcado como *estimate*.
- **Tudo que é aleatório é sorteado uma vez por tentativa**, no `reset()` da fase. Assim, voltar no tempo (R) repete a mesma tentativa. Não use `Math.random()` dentro de `step()`, a não ser para dano.
- **O estado que muda durante a partida** entra em `save()` e `load()`; senão, voltar no tempo quebra.
- **Mais difícil é melhor que mais fácil.**
- Os comentários no código estão em inglês e os textos do jogo em português.
- Os ajustes de tempo e posição ficam em objetos de configuração no topo de cada fase (`zikel`, `colors`, `cuts`...).

## Licença

Código sob a licença MIT (veja `LICENSE`). O three.js (`dist/three.min.js`) é MIT, dos autores do three.js (`dist/three-LICENSE.txt`). Aion 2 e Ludra pertencem aos seus donos; este é um projeto de fãs, sem ligação oficial com o jogo.
