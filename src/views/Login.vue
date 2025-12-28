<template>
    <div class="login-container">
        <div class="background-shape shape-1"></div>
        <div class="background-shape shape-2"></div>
        <el-card class="login-card">
            <div class="login-header">
                <div class="logo-circle"><el-icon>
                        <School />
                    </el-icon></div>
                <h2>校园管理系统</h2>
                <p class="subtitle">管理员登录</p>
            </div>

            <el-form ref="loginFormRef" :model="form" :rules="rules" class="login-form" @keyup.enter="handleLogin">
                <el-form-item prop="loginInput">
                    <el-input v-model="form.loginInput" placeholder="请输入管理员账号或手机号" :prefix-icon="User" size="large">
                    </el-input>
                </el-form-item>
                <el-form-item prop="password">
                    <el-input type="password" v-model="form.password" placeholder="请输入密码" :prefix-icon="Lock" show-password
                        size="large"></el-input>
                </el-form-item>
                <el-button type="primary" class="login-btn" :loading="loading" @click="handleLogin" size="large" round>
                    {{ loading ? '验证中...' : '立即登录' }}
                </el-button>
            </el-form>
            <div class="login-footer"><span>© 2025 NFC School System</span></div>
        </el-card>
    </div>
</template>
  
<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import AV from '../leancloud'
import { User, Lock, School } from '@element-plus/icons-vue'

const router = useRouter()
const loading = ref(false)
const loginFormRef = ref(null)

// 这里的 username 改名为 loginInput 更贴切，代表“登录输入项”
const form = reactive({ loginInput: '', password: '' })

const rules = {
    loginInput: [{ required: true, message: '请输入账号或手机号', trigger: 'blur' }],
    password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const handleLogin = async () => {
    const valid = await loginFormRef.value.validate()
    if (!valid) return

    loading.value = true
    try {
        // --- 核心修改开始 ---

        // 1. 创建两个查询条件
        const nameQuery = new AV.Query('admin')
        nameQuery.equalTo('admin', form.loginInput) // 匹配账号名

        const phoneQuery = new AV.Query('admin')
        phoneQuery.equalTo('phone', form.loginInput) // 匹配手机号

        // 2. 使用 OR 组合查询 (满足 账号匹配 OR 手机号匹配 都可以)
        const mainQuery = AV.Query.or(nameQuery, phoneQuery)

        // 3. 必须同时匹配密码 (OR查询的结果 AND 密码正确)
        mainQuery.equalTo('password', form.password)

        const adminUser = await mainQuery.first()
        // --- 核心修改结束 ---

        if (adminUser) {
            ElMessage.success('登录成功')

            // 后续逻辑不变：获取 teacherId 去查名字
            const teacherId = adminUser.get('teacherId')
            let teacherName = adminUser.get('admin') // 默认显示账号名

            if (teacherId) {
                const tQuery = new AV.Query('teacher_data')
                tQuery.equalTo('teacherId', teacherId)
                const teacherObj = await tQuery.first()
                if (teacherObj) {
                    teacherName = teacherObj.get('name')
                }
            }

            const adminInfo = {
                id: adminUser.id,
                adminAccount: adminUser.get('admin'),
                teacherId: teacherId,
                teacherName: teacherName
            }
            localStorage.setItem('school_admin_info', JSON.stringify(adminInfo))

            router.push('/admin/students')
        } else {
            ElMessage.error('账号/手机号或密码错误')
        }
    } catch (error) {
        console.error(error)
        ElMessage.error('登录出错：' + error.message)
    } finally {
        loading.value = false
    }
}
</script>
  
<style scoped>
/* 保持你之前的样式，或者把下面这些复制进去 */
.login-container {
    height: 100vh;
    display: flex;
    justify-content: center;
    align-items: center;
    background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
    position: relative;
    overflow: hidden;
}

.background-shape {
    position: absolute;
    border-radius: 50%;
    filter: blur(80px);
    z-index: 1;
}

.shape-1 {
    width: 300px;
    height: 300px;
    background: rgba(64, 158, 255, 0.4);
    top: -50px;
    left: -50px;
}

.shape-2 {
    width: 400px;
    height: 400px;
    background: rgba(103, 194, 58, 0.3);
    bottom: -100px;
    right: -100px;
}

.login-card {
    width: 420px;
    z-index: 2;
    border-radius: 16px;
    background: rgba(255, 255, 255, 0.85);
    backdrop-filter: blur(10px);
}

.login-header {
    text-align: center;
    margin-bottom: 30px;
}

.logo-circle {
    width: 60px;
    height: 60px;
    background: #409EFF;
    border-radius: 50%;
    margin: 0 auto 15px;
    display: flex;
    justify-content: center;
    align-items: center;
    color: white;
    font-size: 30px;
}

.login-form {
    padding: 0 20px;
}

.login-btn {
    width: 100%;
    margin-top: 10px;
    font-weight: bold;
}

.login-footer {
    text-align: center;
    margin-top: 20px;
    color: #c0c4cc;
    font-size: 12px;
}
</style>