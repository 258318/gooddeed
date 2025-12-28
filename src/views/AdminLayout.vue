<template>
    <div class="common-layout">
        <el-container style="height: 100vh;">
            <el-aside width="200px" style="background-color: #304156;">
                <el-menu router background-color="#304156" text-color="#fff" active-text-color="#409EFF"
                    :default-active="$route.path">
                    <div style="padding: 20px; color: white; font-weight: bold; text-align: center;">
                        NFC 校园管理
                    </div>
                    <el-menu-item index="/admin/teachers">
                        <span>教师信息管理</span>
                    </el-menu-item>
                    <el-menu-item index="/admin/students">
                        <span>学生信息管理</span>
                    </el-menu-item>
                    <el-menu-item index="/admin/deeds">
                        <span>好人好事记录</span>
                    </el-menu-item>
                    <el-menu-item index="/login" @click="logout">
                        <span>退出登录</span>
                    </el-menu-item>
                </el-menu>
            </el-aside>
            <el-container>
                <el-header style="border-bottom: 1px solid #eee; display: flex; align-items: center;">
                    <h3 style="margin: 0;">后台管理系统</h3>
                </el-header>
                <el-main>
                    <router-view></router-view>
                </el-main>
            </el-container>
        </el-container>
    </div>
</template>
  
<script>
export default {
    methods: {
        loadAdminInfo() {
            const infoStr = localStorage.getItem('school_admin_info');
            if (infoStr) {
                const info = JSON.parse(infoStr);
                // 优先显示教师姓名，如果没有（比如老数据）就显示账号
                this.adminName = info.teacherName || info.adminAccount || '管理员';
            }
        },
        async logout() {
            // 1. 清除 LeanCloud 状态 (以防万一)
            await this.$AV.User.logOut();

            // 2. 核心：清除我们自定义的登录标记
            localStorage.removeItem('school_admin_info');

            // 3. 提示并跳转
            this.$message.success('已退出登录');
            this.$router.push('/login');
        }
    }
}
</script>
<style> body {
     margin: 0;
 }
</style>