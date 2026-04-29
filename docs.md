创建一个太空探索主题的单页 Landing Page。

## 技术栈
- Astro 6（最新稳定版）+ React + TypeScript
- Tailwind CSS 4（通过 @tailwindcss/vite 插件，不用 @astrojs/tailwind）
- GSAP + ScrollTrigger（npm install gsap）
- Google Fonts: Orbitron（标题）+ Space Mono（正文）


## src/styles/global.css
```css
@import "tailwindcss";

@theme {
  --color-space-dark: #0a0a2e;
  --color-space-deep: #050520;
  --color-neon-blue: #00d4ff;
  --color-neon-purple: #7b2ff7;
  --color-star-white: #e8e8ff;
  --font-heading: "Orbitron", sans-serif;
  --font-body: "Space Mono", monospace;
}
```

## 架构规则
- 所有动画组件写成 React .tsx 文件，放在 src/components/
- 在 .astro 页面中用 client:load 或 client:visible 引入
- 排版全部用 Tailwind class（flex, grid, padding, margin, text size, font 等）
- 只有 Canvas 动画、GSAP 直接操纵的 transform、复杂的 glow/shadow 效果等 Tailwind 无法实现的才用 pure CSS / inline style
- GSAP 在 React 组件中用 useEffect + useRef 初始化，用 gsap.context() 包裹并在 cleanup 时 revert
- 每个组件都要有 TypeScript 类型定义

## 页面结构（src/pages/index.astro）
用一个 Layout.astro 包裹，页面由以下 section 组成：
1. Hero Section — 全屏深空背景 + 星空粒子
2. Mission Section — 探索任务介绍
3. Planets Section — 行星卡片展示
4. Stats Section — 数据统计
5. Timeline Section — 太空探索时间线
6. CTA Section — 底部号召行动

## 6 个 GSAP 动画（每个都是独立的 React 组件）

### 动画 1：星空粒子视差背景（StarField.tsx）
- 用 Canvas（useRef<HTMLCanvasElement>）生成 200+ 星星
- 监听鼠标移动，星星做多层视差效果（近的动得多，远的动得少）
- 用 gsap.quickTo() 实现平滑跟随鼠标
- 星星有不同大小和亮度，部分星星有闪烁效果（opacity 循环 tween）
- Canvas 定位用 Tailwind: className="fixed inset-0 -z-10"

### 动画 2：Hero 文字逐字飞入 + 发光（HeroText.tsx）
- 标题 "EXPLORE THE COSMOS" 每个字母用 span 包裹
- 用 gsap.from() 每个字母从随机方向飞入，stagger: 0.05
- 飞入后整体做一次 glow pulse（text-shadow 动画）
- 副标题从底部 fade + slide up（gsap.from opacity:0, y:30）
- 文字大小、字体用 Tailwind class（如 text-6xl font-heading tracking-widest）

### 动画 3：行星卡片 3D 翻转入场（PlanetCards.tsx）
- 每张行星卡片在滚动到时从 rotateY(90deg) + scale(0.8) 翻转入场
- ScrollTrigger trigger 每张卡片，start: "top 80%"
- 翻转完成后 hover 效果：鼠标移动时卡片做微小的 rotateX/rotateY 倾斜（3D tilt，用 onMouseMove 计算角度）
- 卡片布局用 Tailwind grid: className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
- 3D 相关的 perspective、transform-style 用 inline style 或自定义 CSS

### 动画 4：数据计数器滚动触发（StatsCounter.tsx）
- 4 个统计数字（如 "500+ Missions", "8 Planets", "13.8B Years", "100B Stars"）
- 滚动到 Stats Section 时，数字从 0 快速递增到目标值
- 用 gsap.to() 配合 snap 和 onUpdate 回调更新 state
- 数字递增同时，底部的进度条从左到右填充（width 从 0 到 100%）
- 每个数字有 stagger 延迟
- 布局用 Tailwind grid: className="grid grid-cols-2 lg:grid-cols-4 gap-6"

### 动画 5：时间线路径绘制（SpaceTimeline.tsx）
- 左右交替的时间线（1957 Sputnik → 1969 Moon Landing → 2024 Mars...）
- 中间有一条 SVG 竖线，滚动时用 stroke-dashoffset 动画模拟路径绘制（ScrollTrigger scrub）
- 每个时间节点在路径经过时 fade in + scale up
- 节点带发光圆点（用 Tailwind: className="w-4 h-4 rounded-full bg-neon-blue shadow-[0_0_15px_var(--color-neon-blue)]"）
- 左右交替用 Tailwind: even:flex-row-reverse

### 动画 6：火箭升空视差（RocketLaunch.tsx）
- CTA Section 有一个火箭 SVG
- 滚动到底部时火箭从底部飞到顶部，同时微调旋转（ScrollTrigger scrub）
- 火箭尾部有火焰粒子效果（多个小 div 做 opacity + y 循环动画）
- 背景颜色从深蓝渐变到亮紫（ScrollTrigger scrub 改变 background）

## 视觉风格
- 深色主题：space-dark 背景
- neon-blue 和 neon-purple 作为强调色
- 大量 glow 效果（box-shadow, text-shadow）
- 渐变文字（background-clip: text + bg-gradient-to-r）
- 最终效果要像一个真正的太空机构网站，精致、沉浸