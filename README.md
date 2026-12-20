# 捏捏猪 · Leo Pig Club

TypeScript + SVG 互动桌宠引擎，默认只内置捏捏猪。灵感来自[回家的小猪](https://github.com/erictik/leo_pig)。

## 体验
右下角齿轮可选择 A 走动或 B 眼神模式。添加多个资源包后可以勾选一只或多只宠物，开关声音、横屏和常亮。横放设备可自动进入时钟视图，锁定竖屏时可手动旋转画面。戳鼻子、摸头、向上拖动或轻转设备。网页传感器和常亮需要安全上下文及设备支持，小红书陀螺仪需要 9.50+，常亮需要 9.55+。设置只在当前会话有效。

## 本地运行
使用 Node.js 24 和 pnpm，运行以下命令。
```sh
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm run build:web
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```
打开 http://localhost:8080/ 。运行 pnpm run build 构建小红书离线目录 dist，压缩目录内容，确保 index.html 处于 ZIP 根目录。项目不包含发布凭据。

## 扩展角色
在 [pet-packs](https://github.com/erictik/pet-packs) 提交形象。复制审核过的 pets/<id>/pet.json 到本仓库的同名目录，重新构建即可出现在设置中。tools/format.mts 校验导入数据，tools/build.mts 打包资源，src/app.ts 为每只宠物分别创建触摸、动画和物理状态，web/tilt.ts 接入浏览器传感器。当前使用固定脸部锚点与矢量分层，尚未提供 Codex Pet V2 精灵图。

## 许可
代码采用 MIT。捏捏猪由 Erictik 创作，角色形象按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授权。ZCOOL KuaiLe 字体子集按 SIL OFL 1.1 分发，完整条文见 src/index.html。

## 动画和屏幕方向
A 使用前脚交错、重心起伏、垂耳摆动，横屏空闲时在草地上走动。B 将视线、面部、鼻尖分别跟随手势。两种模式均使用 TypeScript 和 SVG，无第三方角色运行库。系统横屏优先，小红书锁定竖屏时对短时 Z 轴角速度积分，停稳约 380ms 后判断转向。静止启动无法推断真实朝向，可用设置手动切换。
