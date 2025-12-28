<template>
    <el-card shadow="never">
      <!-- 1. 顶部搜索栏 -->
      <div class="search-bar">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="学生姓名">
            <el-input v-model="searchForm.studentName" placeholder="搜姓名" clearable @clear="handleSearch" />
          </el-form-item>
          <el-form-item label="好事类型">
            <el-select v-model="searchForm.deedType" placeholder="请选择类型" clearable @change="handleSearch" style="width: 150px">
              <el-option label="拾金不昧" value="拾金不昧" />
              <el-option label="助人为乐" value="助人为乐" />
              <el-option label="爱护公物" value="爱护公物" />
              <el-option label="尊师重道" value="尊师重道" />
              <el-option label="其他" value="其他" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleSearch">查询</el-button>
            <el-button icon="Refresh" @click="resetSearch">重置</el-button>
            <el-button type="success" icon="Plus" @click="openDialog('add')">补录记录</el-button>
          </el-form-item>
        </el-form>
      </div>
  
      <!-- 2. 数据表格 -->
      <el-table :data="deeds" border stripe v-loading="loading" style="width: 100%">
        <el-table-column prop="studentName" label="学生姓名" width="120" />
        
        <el-table-column prop="deedType" label="类型" width="120">
          <template #default="scope">
            <el-tag :type="getTagType(scope.row.deedType)">{{ scope.row.deedType }}</el-tag>
          </template>
        </el-table-column>
  
        <el-table-column prop="deedDesc" label="详细描述" min-width="200" show-overflow-tooltip />
        
        <el-table-column prop="deedTime" label="发生时间" width="180">
          <template #default="scope">
            <!-- 优先显示 deedTime 字段，如果没有则显示创建时间 -->
            {{ scope.row.deedTime || new Date(scope.row.createdAt).toLocaleString() }}
          </template>
        </el-table-column>
  
        <el-table-column prop="teacherName" label="记录老师" width="120" />
  
        <!-- 操作列 -->
        <el-table-column label="操作" width="160" fixed="right">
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
        :title="dialogType === 'add' ? '补录好人好事' : '修改记录'"
        v-model="dialogVisible"
        width="500px"
        @close="resetForm"
      >
        <el-form ref="deedFormRef" :model="formData" :rules="rules" label-width="100px">
          
          <el-form-item label="学生姓名" prop="studentName">
            <el-input v-model="formData.studentName" placeholder="谁做了好事？" />
          </el-form-item>
  
          <el-form-item label="好事类型" prop="deedType">
            <el-select v-model="formData.deedType" placeholder="请选择类型" style="width: 100%">
              <el-option label="拾金不昧" value="拾金不昧" />
              <el-option label="助人为乐" value="助人为乐" />
              <el-option label="爱护公物" value="爱护公物" />
              <el-option label="尊师重道" value="尊师重道" />
              <el-option label="其他" value="其他" />
            </el-select>
          </el-form-item>
  
          <el-form-item label="发生时间" prop="deedTime">
            <el-date-picker
              v-model="formData.deedTime"
              type="datetime"
              placeholder="选择日期时间"
              format="YYYY-MM-DD HH:mm:ss"
              value-format="YYYY-MM-DD HH:mm:ss"
              style="width: 100%"
            />
          </el-form-item>
  
          <el-form-item label="记录老师" prop="teacherName">
            <el-input v-model="formData.teacherName" placeholder="例如：王老师" />
          </el-form-item>
  
          <el-form-item label="详细描述" prop="deedDesc">
            <el-input 
              v-model="formData.deedDesc" 
              type="textarea" 
              :rows="3" 
              placeholder="请详细描述发生了什么..." 
            />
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
  import { Search, Plus, Edit, Delete, Refresh } from '@element-plus/icons-vue'
  
  export default {
    components: { Search, Plus, Edit, Delete, Refresh },
    data() {
      return {
        deeds: [],
        loading: false,
        
        // 分页
        pagination: {
          currentPage: 1,
          pageSize: 10,
          total: 0
        },
  
        // 搜索条件
        searchForm: {
          studentName: '',
          deedType: ''
        },
  
        // 弹窗相关
        dialogVisible: false,
        dialogType: 'add',
        submitting: false,
        currentEditId: null,
  
        // 表单数据
        formData: {
          studentName: '',
          deedType: '',
          deedDesc: '',
          deedTime: '',
          teacherName: ''
        },
  
        // 验证规则
        rules: {
          studentName: [{ required: true, message: '请填写学生姓名', trigger: 'blur' }],
          deedType: [{ required: true, message: '请选择类型', trigger: 'change' }],
          deedDesc: [{ required: true, message: '请填写描述', trigger: 'blur' }],
          teacherName: [{ required: true, message: '请填写记录老师', trigger: 'blur' }]
        }
      }
    },
    mounted() {
      this.fetchDeeds();
    },
    methods: {
      // --- 获取数据 ---
      async fetchDeeds() {
        this.loading = true;
        try {
          const query = new this.$AV.Query('good_deed_data');
  
          // 搜索逻辑
          if (this.searchForm.studentName) {
            query.contains('studentName', this.searchForm.studentName);
          }
          if (this.searchForm.deedType) {
            query.equalTo('deedType', this.searchForm.deedType);
          }
  
          // 计数
          const count = await query.count();
          this.pagination.total = count;
  
          // 分页
          query.skip((this.pagination.currentPage - 1) * this.pagination.pageSize);
          query.limit(this.pagination.pageSize);
          query.descending('createdAt'); // 按时间倒序
  
          const results = await query.find();
          
          this.deeds = results.map(item => ({
            id: item.id,
            createdAt: item.createdAt,
            ...item.attributes
          }));
  
        } catch (error) {
          console.error(error);
          this.$message.error('数据加载失败');
        } finally {
          this.loading = false;
        }
      },
  
      // --- 搜索操作 ---
      handleSearch() {
        this.pagination.currentPage = 1;
        this.fetchDeeds();
      },
      resetSearch() {
        this.searchForm.studentName = '';
        this.searchForm.deedType = '';
        this.handleSearch();
      },
  
      // --- 分页操作 ---
      handleSizeChange(val) {
        this.pagination.pageSize = val;
        this.fetchDeeds();
      },
      handleCurrentChange(val) {
        this.pagination.currentPage = val;
        this.fetchDeeds();
      },
  
      // --- 增删改操作 ---
      openDialog(type, row = null) {
        this.dialogType = type;
        this.dialogVisible = true;
        if (type === 'edit' && row) {
          this.currentEditId = row.id;
          this.formData = { ...row };
        } else {
          this.resetForm();
          // 如果是新增，默认老师名字设为当前登录的管理员（如果有的话）
          // const admin = JSON.parse(localStorage.getItem('school_admin_info'));
          // if(admin) this.formData.teacherName = admin.name;
        }
      },
  
      async submitForm() {
        this.$refs.deedFormRef.validate(async (valid) => {
          if (valid) {
            this.submitting = true;
            try {
              let deed;
              if (this.dialogType === 'add') {
                const DeedClass = this.$AV.Object.extend('good_deed_data');
                deed = new DeedClass();
              } else {
                deed = this.$AV.Object.createWithoutData('good_deed_data', this.currentEditId);
              }
  
              deed.set('studentName', this.formData.studentName);
              deed.set('deedType', this.formData.deedType);
              deed.set('deedDesc', this.formData.deedDesc);
              deed.set('teacherName', this.formData.teacherName);
              deed.set('deedTime', this.formData.deedTime);
  
              await deed.save();
              
              this.$message.success(this.dialogType === 'add' ? '补录成功' : '修改成功');
              this.dialogVisible = false;
              this.fetchDeeds();
  
            } catch (error) {
              this.$message.error('操作失败: ' + error.message);
            } finally {
              this.submitting = false;
            }
          }
        });
      },
  
      handleDelete(row) {
        this.$confirm('确定要删除这条记录吗?', '提示', {
          type: 'warning'
        }).then(async () => {
          try {
            const deed = this.$AV.Object.createWithoutData('good_deed_data', row.id);
            await deed.destroy();
            this.$message.success('删除成功');
            if (this.deeds.length === 1 && this.pagination.currentPage > 1) {
              this.pagination.currentPage--;
            }
            this.fetchDeeds();
          } catch (error) {
            this.$message.error('删除失败');
          }
        }).catch(() => {});
      },
  
      resetForm() {
        this.formData = {
          studentName: '',
          deedType: '',
          deedDesc: '',
          deedTime: '',
          teacherName: ''
        };
        if(this.$refs.deedFormRef) this.$refs.deedFormRef.clearValidate();
      },
  
      // 辅助函数：给不同的类型不同的标签颜色
      getTagType(type) {
        const map = {
          '拾金不昧': 'warning',
          '助人为乐': 'success',
          '爱护公物': '',
          '尊师重道': 'info'
        };
        return map[type] || '';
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