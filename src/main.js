import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import AV from './leancloud'

// 1. 引入 Element Plus (给后台用)
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

// 2. 引入 Vant (给手机端用)
import Vant from 'vant'
import 'vant/lib/index.css' // 记得引入 Vant 样式

const app = createApp(App)

app.config.globalProperties.$AV = AV

app.use(router)
app.use(ElementPlus)
app.use(Vant) // 注册 Vant

// 注册 Element 图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.mount('#app')