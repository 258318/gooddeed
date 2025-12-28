<template>
    <div class="mobile-page">

        <!-- 头部背景 -->
        <div class="header-bg">
            <div class="page-header">
                <div class="page-title">
                    <van-icon name="edit" size="22" style="margin-right: 6px; font-weight: bold;" />
                    好人好事录入
                </div>
                <div class="page-subtitle">让每一份善意都被记录</div>
            </div>
            <div class="glass-circle c1"></div>
            <div class="glass-circle c2"></div>
        </div>

        <!-- 状态提示 -->
        <div v-if="loading" class="state-container">
            <van-loading vertical color="#fff">识别身份中...</van-loading>
        </div>

        <div v-else-if="!student" class="state-container">
            <div class="error-card">
                <van-icon name="warning-o" size="40" color="#ff976a" />
                <p>未识别到学生信息</p>
                <small>NFC ID: {{ nfcId }}</small>
            </div>
        </div>

        <!-- 主要内容 -->
        <div v-else class="content-wrapper animate-slide-up">

            <!-- 身份卡 -->
            <div class="id-card">
                <div class="id-card-left">
                    <div class="avatar-circle">{{ student.name.slice(-1) }}</div>
                </div>
                <div class="id-card-center">
                    <div class="student-name">
                        {{ student.name }}
                        <span class="gender-badge" :class="student.gender === '女' ? 'girl' : 'boy'">
                            <van-icon :name="student.gender === '女' ? 'flower-o' : 'user-o'" />
                        </span>
                    </div>
                    <div class="student-meta">
                        {{ student.classTitle }} <span class="divider">|</span> {{ student.studentId }}
                    </div>
                </div>
                <div class="id-card-right">
                    <van-tag type="success" plain mark>已认证</van-tag>
                </div>
            </div>

            <!-- 表单区域 -->
            <div class="form-section">
                <div class="section-label">本次记录</div>
                <div class="form-box">
                    <van-form @submit="onSubmit">

                        <!-- 记录老师 -->
                        <van-field v-model="form.teacherName" name="teacherName" label="记录老师" placeholder="点击选择或输入"
                            input-align="right" right-icon="arrow" @click-right-icon="showTeacherPicker = true"
                            :rules="[{ required: true, message: '请填写记录人' }]">
                            <template #label>
                                <div class="field-label"><van-icon name="manager-o" /> 记录人</div>
                            </template>
                        </van-field>

                        <!-- 好事类型 -->
                        <van-field v-model="form.deedType" is-link readonly name="deedType" label="好事类型" placeholder="请选择"
                            input-align="right" @click="showTypePicker = true"
                            :rules="[{ required: true, message: '请选择类型' }]">
                            <template #label>
                                <div class="field-label"><van-icon name="medal-o" /> 类型</div>
                            </template>
                        </van-field>

                        <!-- 详细描述 -->
                        <van-field v-model="form.deedDesc" rows="3" autosize label="详细描述" type="textarea"
                            placeholder="请详细描述学生的事迹..." maxlength="100" show-word-limit class="textarea-field"
                            :rules="[{ required: true, message: '请填写描述' }]" />

                        <div class="time-display">
                            <van-icon name="clock-o" /> 记录时间：{{ currentTimeDisplay }}
                        </div>

                        <div class="submit-area">
                            <van-button round block color="linear-gradient(to right, #667eea, #764ba2)" native-type="submit"
                                :loading="submitting" class="shadow-btn">
                                确认提交
                            </van-button>
                        </div>
                    </van-form>
                </div>
            </div>

            <!-- 历史记录 -->
            <div class="history-section">
                <div class="section-label">最近光荣榜</div>
                <div v-if="history.length === 0" class="empty-state">
                    <van-empty description="暂无记录，期待第一次表现！" />
                </div>
                <div v-else class="timeline-box">
                    <div v-for="(item, index) in history" :key="item.id" class="timeline-item">
                        <div class="tl-left">
                            <div class="tl-time">{{ formatTime(item.deedTime || item.createdAt) }}</div>
                            <div class="tl-date">{{ formatDate(item.deedTime || item.createdAt) }}</div>
                        </div>
                        <div class="tl-divider">
                            <div class="tl-dot" :class="index === 0 ? 'active' : ''"></div>
                            <div class="tl-line" v-if="index !== history.length - 1"></div>
                        </div>
                        <div class="tl-content card-shadow">
                            <div class="tl-tag">{{ item.deedType }}</div>
                            <div class="tl-desc">{{ item.deedDesc }}</div>
                            <div class="tl-footer">记录人：{{ item.teacherName }}</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- 弹窗 -->
        <van-popup v-model:show="showTeacherPicker" position="bottom" round>
            <van-picker title="选择老师" :columns="teacherColumns" @confirm="onConfirmTeacher"
                @cancel="showTeacherPicker = false" />
        </van-popup>
        <van-popup v-model:show="showTypePicker" position="bottom" round>
            <van-picker title="好事类型" :columns="typeColumns" @confirm="onConfirmType" @cancel="showTypePicker = false" />
        </van-popup>

    </div>
</template>
  
<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import { showToast, showSuccessToast } from 'vant';
import AV from '../leancloud';

const route = useRoute();
const nfcId = ref('');
const loading = ref(true);
const student = ref(null);
const submitting = ref(false);
const currentTimeDisplay = ref('');
let timer = null;

const form = reactive({ teacherName: '', deedType: '', deedDesc: '' });
const history = ref([]);
const teacherColumns = ref([]);
const typeColumns = [
    { text: '拾金不昧', value: '拾金不昧' },
    { text: '助人为乐', value: '助人为乐' },
    { text: '爱护公物', value: '爱护公物' },
    { text: '尊师重道', value: '尊师重道' },
    { text: '学习进步', value: '学习进步' },
    { text: '劳动积极', value: '劳动积极' },
    { text: '其他', value: '其他' },
];

const showTeacherPicker = ref(false);
const showTypePicker = ref(false);

onMounted(async () => {
    startClock();
    nfcId.value = route.query.nfcid;
    const cachedName = localStorage.getItem('mobile_teacher_name_cache');
    if (cachedName) form.teacherName = cachedName;

    if (nfcId.value) {
        await Promise.all([fetchStudentAndHistory(), fetchTeacherList()]);
    } else {
        loading.value = false;
    }
});

onUnmounted(() => { if (timer) clearInterval(timer); });

const startClock = () => {
    const update = () => {
        const now = new Date();
        currentTimeDisplay.value = now.toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
    };
    update();
    timer = setInterval(update, 1000);
}

const fetchStudentAndHistory = async () => {
    try {
        const query = new AV.Query('student_data');
        query.equalTo('NFCId', nfcId.value);
        const result = await query.first();
        if (result) {
            student.value = { id: result.id, ...result.attributes };
            await fetchHistory();
        }
    } catch (error) { console.error(error); }
    finally { loading.value = false; }
};

// 【修改点 1】拉取老师列表时，给名字加上“老师”后缀
const fetchTeacherList = async () => {
    try {
        const query = new AV.Query('teacher_data');
        query.limit(100);
        query.ascending('name');
        const results = await query.find();
        teacherColumns.value = results.map(t => {
            const rawName = t.get('name');
            // 如果本来名字里没带“老师”，就加上
            const displayName = rawName.endsWith('老师') ? rawName : rawName + '老师';
            return { text: displayName, value: displayName };
        });
    } catch (error) { }
}

const fetchHistory = async () => {
    const q = new AV.Query('good_deed_data');
    q.equalTo('studentName', student.value.name);
    q.descending('createdAt');
    q.limit(10);
    const res = await q.find();
    history.value = res.map(i => ({ id: i.id, createdAt: i.createdAt, ...i.attributes }));
};

const onSubmit = async () => {
    submitting.value = true;
    try {
        const Deed = AV.Object.extend('good_deed_data');
        const deed = new Deed();

        // 【修改点 2】保存 studentId
        deed.set('studentName', student.value.name);
        deed.set('studentId', student.value.studentId); // 这里保存学号

        deed.set('deedType', form.deedType);
        deed.set('deedDesc', form.deedDesc);

        // 【修改点 3】保存时检查是否带“老师”，不带就加上
        let finalTeacherName = form.teacherName.trim();
        if (finalTeacherName && !finalTeacherName.endsWith('老师')) {
            finalTeacherName += '老师';
        }
        deed.set('teacherName', finalTeacherName);

        deed.set('deedTime', currentTimeDisplay.value);

        await deed.save();

        // 缓存时也存处理过的名字
        localStorage.setItem('mobile_teacher_name_cache', finalTeacherName);
        // 更新表单里的显示
        form.teacherName = finalTeacherName;

        showSuccessToast('提交成功');
        form.deedType = '';
        form.deedDesc = '';
        await fetchHistory();
    } catch (error) { showToast('提交失败: ' + error.message); }
    finally { submitting.value = false; }
};

const onConfirmTeacher = ({ selectedOptions }) => { form.teacherName = selectedOptions[0].text; showTeacherPicker.value = false; };
const onConfirmType = ({ selectedOptions }) => { form.deedType = selectedOptions[0].text; showTypePicker.value = false; };

const formatTime = (timeStr) => {
    if (!timeStr) return '';
    const date = new Date(timeStr);
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}
const formatDate = (timeStr) => {
    if (!timeStr) return '';
    const date = new Date(timeStr);
    return `${date.getMonth() + 1}-${date.getDate()}`;
}
</script>
  
<style scoped>
/* 样式保持不变，使用上一版的高级UI */
.mobile-page {
    min-height: 100vh;
    background-color: #f7f8fa;
    font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica, sans-serif;
    padding-bottom: 40px;
}

.header-bg {
    position: relative;
    height: 240px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-bottom-left-radius: 30px;
    border-bottom-right-radius: 30px;
    padding-top: 60px;
    padding-left: 24px;
    padding-right: 24px;
    color: white;
    overflow: hidden;
}

.page-header {
    position: relative;
    z-index: 10;
}

.page-title {
    font-size: 24px;
    font-weight: 800;
    display: flex;
    align-items: center;
    margin-bottom: 8px;
    letter-spacing: 1px;
}

.page-subtitle {
    font-size: 14px;
    opacity: 0.8;
    font-weight: 300;
}

.glass-circle {
    position: absolute;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.1);
    backdrop-filter: blur(5px);
    z-index: 1;
}

.c1 {
    width: 140px;
    height: 140px;
    top: -20px;
    right: -20px;
}

.c2 {
    width: 180px;
    height: 180px;
    bottom: -60px;
    left: -40px;
}

.state-container {
    display: flex;
    justify-content: center;
    margin-top: 100px;
}

.error-card {
    background: white;
    padding: 30px;
    border-radius: 16px;
    text-align: center;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
    color: #666;
}

.content-wrapper {
    margin-top: -100px;
    padding: 0 16px;
    position: relative;
    z-index: 20;
}

.id-card {
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    border-radius: 20px;
    padding: 20px;
    display: flex;
    align-items: center;
    box-shadow: 0 8px 24px rgba(118, 75, 162, 0.15);
    margin-bottom: 24px;
}

.id-card-left .avatar-circle {
    width: 54px;
    height: 54px;
    background: #f0f2f5;
    color: #764ba2;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    font-weight: bold;
    border: 2px solid #fff;
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.1);
}

.id-card-center {
    flex: 1;
    padding-left: 16px;
}

.student-name {
    font-size: 20px;
    font-weight: bold;
    color: #333;
    display: flex;
    align-items: center;
}

.gender-badge {
    font-size: 12px;
    margin-left: 8px;
    padding: 2px 6px;
    border-radius: 10px;
}

.gender-badge.boy {
    background: #e6f7ff;
    color: #1890ff;
}

.gender-badge.girl {
    background: #fff0f6;
    color: #eb2f96;
}

.student-meta {
    font-size: 13px;
    color: #888;
    margin-top: 4px;
}

.divider {
    margin: 0 4px;
    color: #ddd;
}

.section-label {
    font-size: 14px;
    font-weight: bold;
    color: #666;
    margin-bottom: 10px;
    padding-left: 4px;
}

.form-box {
    background: #fff;
    border-radius: 16px;
    overflow: hidden;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03);
    padding: 10px 0;
}

.field-label {
    display: flex;
    align-items: center;
    font-weight: 500;
    color: #333;
}

.field-label .van-icon {
    margin-right: 6px;
    font-size: 16px;
    color: #764ba2;
}

.textarea-field {
    margin-top: 10px;
}

.time-display {
    text-align: right;
    font-size: 12px;
    color: #ccc;
    padding: 10px 16px;
}

.submit-area {
    padding: 16px 20px 24px 20px;
}

.shadow-btn {
    box-shadow: 0 6px 16px rgba(118, 75, 162, 0.3);
    border: none;
    font-size: 16px;
    font-weight: 600;
}

.history-section {
    margin-top: 30px;
}

.empty-state {
    text-align: center;
    padding: 20px;
}

.timeline-box {
    padding: 0 8px;
}

.timeline-item {
    display: flex;
    margin-bottom: 20px;
}

.tl-left {
    width: 50px;
    text-align: right;
    padding-right: 12px;
    padding-top: 4px;
}

.tl-time {
    font-weight: bold;
    font-size: 14px;
    color: #333;
}

.tl-date {
    font-size: 10px;
    color: #999;
}

.tl-divider {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-right: 12px;
}

.tl-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #ddd;
    margin-top: 6px;
}

.tl-dot.active {
    background: #764ba2;
    border: 2px solid #d4c2fc;
    width: 12px;
    height: 12px;
    margin-top: 5px;
}

.tl-line {
    flex: 1;
    width: 1px;
    background: #eee;
    margin-top: 4px;
}

.tl-content {
    flex: 1;
    background: white;
    padding: 12px 16px;
    border-radius: 12px;
    position: relative;
}

.card-shadow {
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.03);
}

.tl-tag {
    font-size: 14px;
    font-weight: bold;
    color: #764ba2;
    margin-bottom: 4px;
}

.tl-desc {
    font-size: 13px;
    color: #555;
    line-height: 1.5;
    margin-bottom: 8px;
}

.tl-footer {
    font-size: 11px;
    color: #bbb;
    text-align: right;
}

.animate-slide-up {
    animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes slideUp {
    from {
        transform: translateY(40px);
        opacity: 0;
    }

    to {
        transform: translateY(0);
        opacity: 1;
    }
}</style>