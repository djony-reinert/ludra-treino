# Regravar os vídeos do README

O próprio jogo grava os vídeos em `docs/`, quadro a quadro, com um piloto automático. Só o canvas da arena entra no vídeo. As legendas, as teclas e os gestos de toque são desenhados por cima, e os botões e menus da página ficam de fora. Assim, os vídeos continuam valendo quando a interface muda.

1. Inicie o servidor de gravação. Ele serve o jogo em http://127.0.0.1:8766 e salva os quadros em `tools/video/frames/`:
   ```
   python tools/video/recserver.py
   ```
2. Abra http://127.0.0.1:8766/index.html no Chrome, abra o console e rode:
   ```js
   await new Promise(r=>{const s=document.createElement("script");s.src="/__rec.js";s.onload=r;document.body.append(s)});
   recordDesktop();   // ou recordMobile()
   ```
   Espere terminar: no fim a função devolve o número de quadros gravados.
3. Monte os MP4 com o ffmpeg:
   ```
   ffmpeg -framerate 30 -i tools/video/frames/desktop/%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 24 -movflags +faststart docs/video-desktop.mp4
   ffmpeg -framerate 30 -i tools/video/frames/mobile/%05d.jpg  -c:v libx264 -pix_fmt yuv420p -crf 24 -movflags +faststart docs/video-celular.mp4
   ```

Os trechos (Draupnir, Zikel, voltar no tempo, Urugugu, tabuleiro) e as legendas ficam em `rec.js`.
