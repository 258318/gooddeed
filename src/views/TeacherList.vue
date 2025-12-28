<template>
    <el-card shadow="never">
      <!-- 顶部操作栏 -->
      <div class="search-bar">
        <el-form :inline="true" :model="searchForm">
          <el-form-item label="姓名"><el-input v-model="searchForm.name" placeholder="搜姓名" clearable @clear="handleSearch" /></el-form-item>
          <el-form-item label="手机号"><el-input v-model="searchForm.phone" placeholder="搜手机号" clearable @clear="handleSearch" /></el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleSearch">查询</el-button>
            <el-button icon="Refresh" @click="resetSearch">重置</el-button>
            <el-button type="success" icon="Plus" @click="openDialog('add')">新增教师</el-button>
          </el-form-item>
        </el-form>
      </div>
  
      <!-- 表格 -->
      <el-table :data="teachers" border stripe v-loading="loading">
        <!-- 直接展示 LeanCloud 自动生成的 objectId -->
        <el-table-column prop="id" label="系统ID (ObjectID)" width="220" />
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="gender" label="性别" width="80" />
        <el-table-column prop="phone" label="手机号" width="150" />
        <el-table-column label="身份" width="120">
          <template #default="scope">
            <el-tag v-if="scope.row.isAdmin" type="success">管理员</el-tag>
            <el-tag v-else type="info">普通教师</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" min-width="280" fixed="right">
          <template #default="scope">
            <el-button v-if="!scope.row.isAdmin" size="small" type="warning" icon="Key" @click="openAdminDialog(scope.row)">设为管理员</el-button>
            <el-button v-if="scope.row.isAdmin" size="small" type="info" icon="Lock" @click="openResetDialog(scope.row)">重置密码</el-button>
            <el-button size="small" type="primary" link icon="Edit" @click="openDialog('edit', scope.row)">编辑</el-button>
            <el-button size="small" type="danger" link icon="Delete" @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
  
      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination 
          v-model:current-page="pagination.currentPage" 
          v-model:page-size="pagination.pageSize" 
          :total="pagination.total" 
          layout="total, prev, pager, next"
          @current-change="handleCurrentChange"
        />
      </div>
  
      <!-- 弹窗1：教师信息 -->
      <el-dialog :title="dialogType==='add'?'新增教师':'编辑'" v-model="dialogVisible" width="500px" @close="resetForm">
        <el-form ref="formRef" :model="formData" :rules="rules" label-width="80px">
          <!-- 彻底移除ID输入框，因为 objectId 是保存后才有的 -->
          <el-form-item label="姓名" prop="name"><el-input v-model="formData.name"></el-input></el-form-item>
          <el-form-item label="性别" prop="gender">
            <el-radio-group v-model="formData.gender"><el-radio label="男">男</el-radio><el-radio label="女">女</el-radio></el-radio-group>
          </el-form-item>
          <el-form-item label="科目"><el-input v-model="formData.subject"></el-input></el-form-item>
          <el-form-item label="手机号" prop="phone"><el-input v-model="formData.phone"></el-input></el-form-item>
        </el-form>
        <template #footer><el-button @click="submitForm" type="primary">保存</el-button></template>
      </el-dialog>
  
      <!-- 弹窗2：设为管理员 -->
      <el-dialog title="设为管理员" v-model="adminDialogVisible" width="400px">
        <p>将 <b>{{ currentTeacher?.name }}</b> 设为管理员。</p>
        <p style="font-size:12px; color:#999">系统将使用该教师的 ObjectID ({{ currentTeacher?.id }}) 进行关联。</p>
        <el-form label-width="80px">
          <el-form-item label="登录账号"><el-input v-model="adminForm.username" placeholder="默认使用姓名" /></el-form-item>
          <el-form-item label="登录密码"><el-input v-model="adminForm.password" type="password" show-password /></el-form-item>
        </el-form>
        <template #footer><el-button @click="confirmSetAdmin" type="success">确认设置</el-button></template>
      </el-dialog>
  
      <!-- 弹窗3：重置密码 -->
      <el-dialog title="重置密码" v-model="resetDialogVisible" width="400px">
        <p>重置管理员 <b>{{ currentTeacher?.name }}</b> 的密码。</p>
        <el-input v-model="newPassword" placeholder="请输入新密码" type="password" show-password />
        <template #footer><el-button @click="confirmReset" type="primary">确认重置</el-button></template>
      </el-dialog>
  
    </el-card>
  </template>
  
  <script setup>
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import AV from '../leancloud'
  import { Search, Plus, Edit, Delete, Key, Lock, Refresh } from '@element-plus/icons-vue'
  
  const teachers = ref([])
  const loading = ref(false)
  const pagination = reactive({ currentPage: 1, pageSize: 10, total: 0 })
  const searchForm = reactive({ name: '', phone: '' })
  
  // 弹窗状态
  const dialogVisible = ref(false)
  const adminDialogVisible = ref(false)
  const resetDialogVisible = ref(false)
  const dialogType = ref('add')
  const currentTeacher = ref(null)
  
  const formRef = ref(null)
  // 注意：formData 里不再需要 teacherId 字段了
  const formData = reactive({ name: '', gender: '男', subject: '', phone: '' })
  const adminForm = reactive({ username: '', password: '' })
  const newPassword = ref('')
  
  const rules = {
    name: [{ required: true, message: '姓名不能为空', trigger: 'blur' }],
    phone: [{ required: true, message: '手机号不能为空', trigger: 'blur' }]
  }
  
  onMounted(() => { fetchTeachers() })
  
  // --- 1. 获取列表 ---
  const fetchTeachers = async () => {
    loading.value = true
    try {
      const query = new AV.Query('teacher_data')
      if (searchForm.name) query.contains('name', searchForm.name)
      if (searchForm.phone) query.contains('phone', searchForm.phone)
      pagination.total = await query.count()
      query.skip((pagination.currentPage - 1) * pagination.pageSize)
      query.limit(pagination.pageSize)
      query.descending('createdAt')
      
      const results = await query.find()
      // 关键：LeanCloud 返回的对象自带 .id 属性，就是 objectId
      teachers.value = results.map(item => ({ 
        id: item.id, 
        ...item.attributes 
      }))
    } catch (e) { ElMessage.error('加载失败') } 
    finally { loading.value = false }
  }
  
  // --- 2. 打开弹窗 ---
  const openDialog = (type, row) => {
    dialogType.value = type
    dialogVisible.value = true
    if (type === 'edit') {
      Object.assign(formData, row)
      currentTeacher.value = row
    } else {
      // 新增时清空表单
      Object.assign(formData, { name: '', gender: '男', subject: '', phone: '' })
    }
  }
  
  // --- 3. 保存 ---
  const submitForm = async () => {
    await formRef.value.validate()
    try {
      let teacherObj
      if (dialogType.value === 'add') {
        const Teacher = AV.Object.extend('teacher_data')
        teacherObj = new Teacher()
        teacherObj.set('isAdmin', false)
      } else {
        teacherObj = AV.Object.createWithoutData('teacher_data', currentTeacher.value.id)
      }
      
      // 不再保存 customId，直接利用系统 ID
      teacherObj.set('name', formData.name)
      teacherObj.set('gender', formData.gender)
      teacherObj.set('subject', formData.subject)
      teacherObj.set('phone', formData.phone)
      
      await teacherObj.save()
      ElMessage.success('保存成功')
      dialogVisible.value = false
      fetchTeachers()
    } catch (e) { ElMessage.error('保存失败: ' + e.message) }
  }
  
  // --- 4. 设为管理员 ---
  const openAdminDialog = (row) => {
    currentTeacher.value = row
    adminForm.username = row.name
    adminForm.password = ''
    adminDialogVisible.value = true
  }
  
  const confirmSetAdmin = async () => {
    if (!adminForm.password) return ElMessage.warning('请输入密码')
    try {
      const Admin = AV.Object.extend('admin')
      const newAdmin = new Admin()
      
      newAdmin.set('admin', adminForm.username)
      newAdmin.set('password', adminForm.password)
      newAdmin.set('phone', currentTeacher.value.phone)
      
      // 【核心变化】：直接把 教师的 objectId 存入 teacherId 字段
      // 这样以后查关联，就查 teacherId == currentTeacher.value.id
      newAdmin.set('teacherId', currentTeacher.value.id) 
      
      await newAdmin.save()
  
      const tObj = AV.Object.createWithoutData('teacher_data', currentTeacher.value.id)
      tObj.set('isAdmin', true)
      await tObj.save()
  
      ElMessage.success('设置成功')
      adminDialogVisible.value = false
      fetchTeachers()
    } catch (e) { ElMessage.error('设置失败: ' + e.message) }
  }
  
  // --- 5. 重置密码 ---
  const openResetDialog = (row) => {
    currentTeacher.value = row
    newPassword.value = ''
    resetDialogVisible.value = true
  }
  
  const confirmReset = async () => {
    if (!newPassword.value) return ElMessage.warning('请输入新密码')
    try {
      const query = new AV.Query('admin')
      // 【核心变化】：用 teacherId（即 objectId）来查找管理员账号
      query.equalTo('teacherId', currentTeacher.value.id)
      const adminUser = await query.first()
      
      if (adminUser) {
        adminUser.set('password', newPassword.value)
        await adminUser.save()
        ElMessage.success('密码重置成功')
        resetDialogVisible.value = false
      } else { ElMessage.error('找不到关联账号') }
    } catch (e) { ElMessage.error('重置失败') }
  }
  
  // --- 6. 删除 ---
  const handleDelete = (row) => {
    ElMessageBox.confirm('确定删除吗？', '警告', { type: 'warning' })
      .then(async () => {
        try {
          const tObj = AV.Object.createWithoutData('teacher_data', row.id)
          await tObj.destroy()
          if (row.isAdmin) {
            const query = new AV.Query('admin')
            // 这里的关联也是 row.id
            query.equalTo('teacherId', row.id) 
            const adminObj = await query.first()
            if (adminObj) await adminObj.destroy()
          }
          ElMessage.success('删除成功')
          fetchTeachers()
        } catch (e) { ElMessage.error('删除失败') }
      })
  }
  
  const handleSearch = () => { pagination.currentPage = 1; fetchTeachers() }
  const resetSearch = () => { searchForm.name = ''; searchForm.phone = ''; handleSearch() }
  const handleCurrentChange = (val) => { pagination.currentPage = val; fetchTeachers() }
  const resetForm = () => { if(formRef.value) formRef.value.resetFields() }
  </script>
  
  <style scoped>
  .search-bar { background: #f5f7fa; padding: 15px; margin-bottom: 20px; border-radius: 4px; }
  .pagination-container { margin-top: 20px; display: flex; justify-content: flex-end; }
  </style>