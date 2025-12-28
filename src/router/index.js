import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue')
  },
  {
    path: '/admin',
    name: 'AdminLayout',
    component: () => import('../views/AdminLayout.vue'),
    children: [
      {
        path: 'students',
        name: 'StudentList',
        component: () => import('../views/StudentList.vue'),
        meta: { title: '学生管理' }
      },
      {
        path: 'deeds',
        name: 'DeedList',
        component: () => import('../views/DeedList.vue'),
        meta: { title: '好人好事' }
      },
      {
        path: 'teachers',
        name: 'TeacherList',
        component: () => import('../views/TeacherList.vue'),
        meta: { title: '教师管理' }
      },
    ]
  }, 
  {
    path: '/mobile',
    name: 'MobileRecord',
    component: () => import('../views/MobileRecord.vue'),
    meta: { title: '好人好事录入' }
  },

]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

// ----------------------------------------------------
// 修改后的路由守卫
// ----------------------------------------------------
router.beforeEach((to, from, next) => {
  // 检查要去的地方是不是后台 (/admin 开头)
  if (to.path.startsWith('/admin')) {
    // 检查本地有没有登录标记
    const adminInfo = localStorage.getItem('school_admin_info');

    if (adminInfo) {
      // 有标记，放行
      next();
    } else {
      // 没标记，踢回登录页
      next('/login');
    }
  } else {
    // 去其他页面（比如登录页），直接放行
    next();
  }
});

export default router