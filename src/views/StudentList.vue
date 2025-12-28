<template>
    <el-card shadow="never">
      <!-- 1. 顶部搜索栏和操作按钮 -->
      <div class="search-bar">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="姓名">
            <el-input v-model="searchForm.name" placeholder="输入姓名查询" clearable @clear="handleSearch" />
          </el-form-item>
          <el-form-item label="学号">
            <el-input v-model="searchForm.studentId" placeholder="输入学号查询" clearable @clear="handleSearch" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleSearch">查询</el-button>
            <el-button icon="Refresh" @click="resetSearch">重置</el-button>
            <el-button type="success" icon="Plus" @click="openDialog('add')">新增学生</el-button>
          </el-form-item>
        </el-form>
      </div>
  
      <!-- 2. 数据表格 -->
      <el-table :data="students" border stripe v-loading="loading" style="width: 100%">
        <el-table-column prop="name" label="姓名" width="100" />
        <el-table-column prop="gender" label="性别" width="80">
          <template #default="scope">
            <el-tag :type="scope.row.gender === '男' ? '' : 'danger'">
              {{ scope.row.gender }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="studentId" label="学号" width="140" />
        <el-table-column prop="classTitle" label="班级" width="140" />
        <el-table-column prop="parentPhone" label="家长电话" width="140" />
        <el-table-column prop="birthday" label="生日" width="120" />
        <el-table-column prop="NFCId" label="NFC卡号" min-width="150" />
        
        <!-- 操作列 -->
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="scope">
            <el-button size="small" type="primary" link icon="Edit" @click="openDialog('edit', scope.row)">
              编辑
            </el-button>
            <el-button size="small" type="danger" link icon="Delete" @click="handleDelete(scope.row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
  
      <!-- 3. 分页组件 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.currentPage"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="pagination.total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
  
      <!-- 4. 新增/编辑 弹窗 -->
      <el-dialog
        :title="dialogType === 'add' ? '新增学生' : '编辑学生信息'"
        v-model="dialogVisible"
        width="500px"
        @close="resetForm"
      >
        <el-form ref="studentFormRef" :model="formData" :rules="rules" label-width="80px">
          <el-form-item label="姓名" prop="name">
            <el-input v-model="formData.name" placeholder="请输入姓名" />
          </el-form-item>
          
          <el-form-item label="性别" prop="gender">
            <el-radio-group v-model="formData.gender">
              <el-radio label="男">男</el-radio>
              <el-radio label="女">女</el-radio>
            </el-radio-group>
          </el-form-item>
  
          <el-form-item label="学号" prop="studentId">
            <el-input v-model="formData.studentId" placeholder="请输入学号" />
          </el-form-item>
  
          <el-form-item label="班级" prop="classTitle">
            <el-input v-model="formData.classTitle" placeholder="例如：三年级2班" />
          </el-form-item>
  
          <el-form-item label="家长电话" prop="parentPhone">
            <el-input v-model="formData.parentPhone" placeholder="请输入手机号" />
          </el-form-item>
  
          <el-form-item label="生日" prop="birthday">
            <el-date-picker
              v-model="formData.birthday"
              type="date"
              placeholder="选择日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              style="width: 100%"
            />
          </el-form-item>
  
          <el-form-item label="NFC卡号" prop="NFCId">
            <el-input v-model="formData.NFCId" placeholder="请录入NFC ID" />
          </el-form-item>
        </el-form>
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="dialogVisible = false">取消</el-button>
            <el-button type="primary" @click="submitForm" :loading="submitting">确定</el-button>
          </span>
        </template>
      </el-dialog>
    </el-card>
  </template>
  
  <script>
  import { Search, Plus, Edit, Delete, Refresh } from '@element-plus/icons-vue' // 图标需要单独引入
  
  export default {
    // 注册组件内使用的图标
    components: { Search, Plus, Edit, Delete, Refresh },
    
    data() {
      return {
        // 表格数据
        students: [],
        loading: false,
        
        // 分页配置
        pagination: {
          currentPage: 1,
          pageSize: 10,
          total: 0
        },
  
        // 搜索表单
        searchForm: {
          name: '',
          studentId: ''
        },
  
        // 弹窗控制
        dialogVisible: false,
        dialogType: 'add', // 'add' 或 'edit'
        submitting: false,
        currentEditId: null, // 编辑时存 ID 用
  
        // 弹窗表单数据
        formData: {
          name: '',
          gender: '男',
          studentId: '',
          classTitle: '',
          parentPhone: '',
          birthday: '',
          NFCId: ''
        },
  
        // 表单验证规则
        rules: {
          name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
          studentId: [{ required: true, message: '请输入学号', trigger: 'blur' }],
          classTitle: [{ required: true, message: '请输入班级', trigger: 'blur' }],
          NFCId: [{ required: true, message: '请输入NFC卡号', trigger: 'blur' }]
        }
      }
    },
    mounted() {
      this.fetchStudents();
    },
    methods: {
      // --- 核心：获取数据（带搜索和分页） ---
      async fetchStudents() {
        this.loading = true;
        try {
          const query = new this.$AV.Query('student_data');
  
          // 1. 如果有搜索条件，添加查询条件
          if (this.searchForm.name) {
            query.contains('name', this.searchForm.name); // 模糊查询
          }
          if (this.searchForm.studentId) {
            query.contains('studentId', this.searchForm.studentId);
          }
  
          // 2. 先查询总条数（用于分页显示）
          const count = await query.count();
          this.pagination.total = count;
  
          // 3. 设置分页
          // skip: 跳过前面多少条 ( (页码-1) * 每页数量 )
          query.skip((this.pagination.currentPage - 1) * this.pagination.pageSize);
          query.limit(this.pagination.pageSize); // 限制取多少条
  
          // 4. 按创建时间倒序（新的在前面）
          query.descending('createdAt');
  
          const results = await query.find();
  
          // 5. 格式化数据
          this.students = results.map(item => ({
            id: item.id, // 必须留着这个 ID，修改删除要用
            ...item.attributes
          }));
  
        } catch (error) {
          console.error(error);
          this.$message.error('数据加载失败');
        } finally {
          this.loading = false;
        }
      },
  
      // --- 搜索与重置 ---
      handleSearch() {
        this.pagination.currentPage = 1; // 搜索时重置回第一页
        this.fetchStudents();
      },
      resetSearch() {
        this.searchForm.name = '';
        this.searchForm.studentId = '';
        this.handleSearch();
      },
  
      // --- 分页事件 ---
      handleSizeChange(val) {
        this.pagination.pageSize = val;
        this.fetchStudents();
      },
      handleCurrentChange(val) {
        this.pagination.currentPage = val;
        this.fetchStudents();
      },
  
      // --- 增删改逻辑 ---
      
      // 打开弹窗
      openDialog(type, row = null) {
        this.dialogType = type;
        this.dialogVisible = true;
        
        if (type === 'edit' && row) {
          // 如果是编辑，把行数据回填到表单
          this.currentEditId = row.id;
          // 使用解构赋值复制数据，防止直接修改表格
          this.formData = { ...row };
        } else {
          // 如果是新增，重置表单
          this.resetForm();
        }
      },
  
      // 提交表单（新增或保存）
      async submitForm() {
        this.$refs.studentFormRef.validate(async (valid) => {
          if (valid) {
            this.submitting = true;
            try {
              // 根据类型创建 LeanCloud 对象
              let student;
              if (this.dialogType === 'add') {
                // 新增：创建新对象
                const StudentClass = this.$AV.Object.extend('student_data');
                student = new StudentClass();
              } else {
                // 编辑：根据 ID 获取对象
                student = this.$AV.Object.createWithoutData('student_data', this.currentEditId);
              }
  
              // 设置字段值
              student.set('name', this.formData.name);
              student.set('gender', this.formData.gender);
              student.set('studentId', this.formData.studentId);
              student.set('classTitle', this.formData.classTitle);
              student.set('parentPhone', this.formData.parentPhone);
              student.set('birthday', this.formData.birthday);
              student.set('NFCId', this.formData.NFCId);
  
              // 保存到云端
              await student.save();
  
              this.$message.success(this.dialogType === 'add' ? '新增成功' : '修改成功');
              this.dialogVisible = false;
              this.fetchStudents(); // 刷新列表
              
            } catch (error) {
              console.error(error);
              this.$message.error('操作失败: ' + error.message);
            } finally {
              this.submitting = false;
            }
          }
        });
      },
  
      // 删除数据
      handleDelete(row) {
        this.$confirm(`确定要删除学生 "${row.name}" 吗?`, '警告', {
          confirmButtonText: '确定删除',
          cancelButtonText: '取消',
          type: 'warning'
        }).then(async () => {
          try {
            const student = this.$AV.Object.createWithoutData('student_data', row.id);
            await student.destroy();
            this.$message.success('删除成功');
            // 如果当前页只有一条数据且被删了，尝试回到上一页
            if (this.students.length === 1 && this.pagination.currentPage > 1) {
              this.pagination.currentPage--;
            }
            this.fetchStudents();
          } catch (error) {
            this.$message.error('删除失败');
          }
        }).catch(() => {});
      },
  
      // 重置表单数据
      resetForm() {
        this.formData = {
          name: '',
          gender: '男',
          studentId: '',
          classTitle: '',
          parentPhone: '',
          birthday: '',
          NFCId: ''
        };
        if (this.$refs.studentFormRef) {
          this.$refs.studentFormRef.clearValidate();
        }
      }
    }
  }
  </script>
  
  <style scoped>
  .search-bar {
    margin-bottom: 20px;
    background: #f5f7fa;
    padding: 15px;
    border-radius: 4px;
  }
  .pagination-container {
    margin-top: 20px;
    display: flex;
    justify-content: flex-end;
  }
  </style>